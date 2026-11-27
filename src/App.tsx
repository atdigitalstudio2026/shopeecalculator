import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Menu, CheckCircle2 } from 'lucide-react';
import {
  getCategoryById,
  getEffectiveCategoryGroup,
  ShopType,
} from './data/shopeeFees';
import {
  CalculatorInput,
  computePricing,
  DEFAULT_CALCULATOR_INPUT,
  SavedSkuItem,
} from './utils/calculator';
import { ActiveTab, Sidebar } from './components/Sidebar';
import { CalculatorView } from './components/CalculatorView';

const ReverseCalculatorView = lazy(() =>
  import('./components/ReverseCalculatorView').then((m) => ({
    default: m.ReverseCalculatorView,
  }))
);
const ComparisonView = lazy(() =>
  import('./components/ComparisonView').then((m) => ({
    default: m.ComparisonView,
  }))
);
const SavedSkusView = lazy(() =>
  import('./components/SavedSkusView').then((m) => ({
    default: m.SavedSkusView,
  }))
);
const RateReferenceView = lazy(() =>
  import('./components/RateReferenceView').then((m) => ({
    default: m.RateReferenceView,
  }))
);

const STORAGE_KEY_SKUS = 'labashopee_saved_skus_v1';

function buildSavedSku(input: CalculatorInput, id: string): SavedSkuItem {
  const res = computePricing(input);
  const cat = getCategoryById(input.categoryId);
  return {
    id,
    savedAt: new Date().toISOString(),
    input: { ...input },
    summary: {
      sellingPrice: res.sellingPrice,
      netProfit: res.netProfit,
      netMarginPercent: res.netMarginPercent,
      totalShopeeDeductions: res.totalShopeeDeductions,
      totalTaxBurden: res.totalTaxBurden,
      categoryName: cat.name,
      categoryGroup: getEffectiveCategoryGroup(cat, input.shopType),
    },
  };
}

function getInitialSavedSkus(): SavedSkuItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SKUS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }

  // Provide 3 realistic initial examples across different categories & shop types
  const sample1: CalculatorInput = {
    ...DEFAULT_CALCULATOR_INPUT,
    productName: 'Kemeja Linen Oversize Wanita',
    shopType: 'star',
    categoryId: 'fashion_pakaian',
    hpp: 68000,
    packingCost: 2500,
    taxMode: 'pkp_11',
    hppIncludesPpnInput: true,
    targetMarginPercent: 20,
  };
  const sample2: CalculatorInput = {
    ...DEFAULT_CALCULATOR_INPUT,
    productName: 'Date Crown Kurma Khenaizi (1kg) dari UAE in Box',
    shopType: 'mall',
    categoryId: 'kurma_bahan_pokok',
    hpp: 58000,
    packingCost: 2500,
    enableGox: true,
    promoXtra: 'none',
    enableLiveXtra: true,
    adsAcosPercent: 0,
    autoTopUpPromoFixed: 1055,
    taxMode: 'pkp_11',
    hppIncludesPpnInput: true,
    includePph22: true,
    calcMode: 'check_margin',
    manualSellingPrice: 95000,
  };
  const sample3: CalculatorInput = {
    ...DEFAULT_CALCULATOR_INPUT,
    productName: 'Smart TV 43 Inch 4K UHD',
    shopType: 'mall',
    categoryId: 'elektronik_besar',
    productSize: 'special',
    hpp: 2850000,
    packingCost: 35000,
    promoXtra: 'xtra',
    adsAcosPercent: 2,
    taxMode: 'pkp_11',
    hppIncludesPpnInput: true,
    includePph22: true,
    targetMarginPercent: 12,
    roundingMode: '900',
  };

  return [
    buildSavedSku(sample1, 'seed-1'),
    buildSavedSku(sample2, 'seed-2'),
    buildSavedSku(sample3, 'seed-3'),
  ];
}

const TAB_TITLES: Record<ActiveTab, { breadcrumb: string; title: string }> = {
  calculator: {
    breadcrumb: 'Workspace / Kalkulator Harga',
    title: 'Kalkulator Harga Jual Ideal',
  },
  reverse: {
    breadcrumb: 'Workspace / Perhitungan Terbalik',
    title: 'Perhitungan Terbalik (Cek Potongan & Laba)',
  },
  comparison: {
    breadcrumb: 'Workspace / Perbandingan Toko',
    title: 'Perbandingan Tipe Toko',
  },
  saved: {
    breadcrumb: 'Workspace / Daftar SKU',
    title: 'Daftar Simulasi SKU Tersimpan',
  },
  rates: {
    breadcrumb: 'Workspace / Referensi Tarif',
    title: 'Referensi Tarif Shopee Indonesia',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('calculator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [input, setInput] = useState<CalculatorInput>(DEFAULT_CALCULATOR_INPUT);
  const [savedSkus, setSavedSkus] = useState<SavedSkuItem[]>(() =>
    getInitialSavedSkus()
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const result = useMemo(() => computePricing(input), [input]);
  const reverseResult = useMemo(
    () =>
      computePricing({
        ...input,
        calcMode: 'check_margin',
      }),
    [input]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SKUS, JSON.stringify(savedSkus));
    } catch {
      // ignore storage quota errors
    }
  }, [savedSkus]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleSaveSku = (modeOverride?: 'find_price' | 'check_margin') => {
    const effectiveMode =
      modeOverride ?? (activeTab === 'reverse' ? 'check_margin' : input.calcMode);
    const activeRes =
      effectiveMode === 'check_margin' ? reverseResult : result;

    if (!activeRes.feasible || activeRes.sellingPrice <= 0) {
      showToast('Pastikan perhitungan valid sebelum menyimpan SKU.');
      return;
    }
    const newItem = buildSavedSku(
      {
        ...input,
        calcMode: effectiveMode,
        productName: input.productName.trim() || 'Produk Shopee Baru',
      },
      `sku-${Date.now()}`
    );
    setSavedSkus((prev) => [newItem, ...prev]);
    showToast(`"${newItem.input.productName}" disimpan ke Daftar SKU`);
  };

  const handleLoadSku = (item: SavedSkuItem) => {
    setInput({
      ...DEFAULT_CALCULATOR_INPUT,
      ...item.input,
      autoDetectCategory: item.input.autoDetectCategory ?? false,
    });
    setActiveTab(item.input.calcMode === 'check_margin' ? 'reverse' : 'calculator');
    showToast(`Memuat simulasi "${item.input.productName}"`);
  };

  const handleDeleteSku = (id: string) => {
    setSavedSkus((prev) => prev.filter((it) => it.id !== id));
    showToast('SKU dihapus dari daftar');
  };

  const handleReset = () => {
    setInput(DEFAULT_CALCULATOR_INPUT);
    showToast('Parameter dikembalikan ke nilai default');
  };

  const handleApplyShopType = (shopType: ShopType) => {
    setInput((prev) => ({
      ...prev,
      shopType,
      useCustomAdminRate: false,
      useCustomGoxRate: false,
    }));
    setActiveTab('calculator');
    showToast('Tipe toko & otomatisasi tarif diperbarui');
  };

  const handleSelectCategoryFromRef = (categoryId: string) => {
    const cat = getCategoryById(categoryId);
    setInput((prev) => ({
      ...prev,
      categoryId,
      autoDetectCategory: false,
      productSize: cat.defaultSize,
      useCustomAdminRate: false,
      useCustomGoxRate: false,
    }));
    setActiveTab('calculator');
    showToast(`Kategori "${cat.name}" diterapkan`);
  };

  const handleOpenForwardWithTarget = (targetMargin: number) => {
    setInput((prev) => ({
      ...prev,
      calcMode: 'find_price',
      marginMode: 'margin_price',
      targetMarginPercent: targetMargin,
    }));
    setActiveTab('calculator');
    showToast(`Dibuka di Kalkulator Harga Ideal (target margin ${targetMargin}%)`);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        savedCount={savedSkus.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Strict SaaS Top Bar Contract: Breadcrumb Left + 1 Primary Action Right) */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 truncate hidden sm:block">
                {TAB_TITLES[activeTab].breadcrumb}
              </p>
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {TAB_TITLES[activeTab].title}
              </h1>
            </div>
          </div>

          <div className="shrink-0">
            {activeTab === 'calculator' || activeTab === 'reverse' ? (
              <button
                type="button"
                onClick={() => handleSaveSku()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#EE4D2D] hover:bg-[#D73A1B] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Simpan ke Daftar SKU
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('calculator')}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Kembali ke Kalkulator
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'calculator' && (
            <CalculatorView
              input={input}
              result={result}
              onChange={setInput}
              onReset={handleReset}
              onSaveSku={() => handleSaveSku()}
              onGoToComparison={() => setActiveTab('comparison')}
            />
          )}

          {activeTab !== 'calculator' && (
            <Suspense
              fallback={
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
                  Memuat tampilan...
                </div>
              }
            >
              {activeTab === 'reverse' && (
                <ReverseCalculatorView
                  input={input}
                  result={reverseResult}
                  onChange={setInput}
                  onReset={handleReset}
                  onSaveSku={() => handleSaveSku('check_margin')}
                  onOpenForwardWithTarget={handleOpenForwardWithTarget}
                />
              )}

              {activeTab === 'comparison' && (
                <ComparisonView
                  input={input}
                  currentResult={result}
                  onApplyShopType={handleApplyShopType}
                />
              )}

              {activeTab === 'saved' && (
                <SavedSkusView
                  items={savedSkus}
                  onLoadItem={handleLoadSku}
                  onDeleteItem={handleDeleteSku}
                  onGoToCalculator={() => setActiveTab('calculator')}
                />
              )}

              {activeTab === 'rates' && (
                <RateReferenceView
                  onSelectCategory={handleSelectCategoryFromRef}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      {/* Transient Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-slate-900 text-white px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
