import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Search,
  ChevronDown,
  HelpCircle,
  AlertTriangle,
  TrendingUp,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import {
  CATEGORY_GROUP_META,
  CategoryGroup,
  detectCategoryFromProductName,
  getCategoryById,
  getEffectiveCategoryGroup,
  getShopGroupDisplayLabel,
  GOX_CAPS,
  LIVE_XTRA_CONFIG,
  MALL_PAYMENT_FEE_CONFIG,
  MarginMode,
  PRODUCT_CATEGORIES,
  PROMO_XTRA_CONFIG,
  PromoXtraType,
  RoundingMode,
  SAMPLE_PRODUCT_PROMPTS,
  SHOP_TYPES,
  TAX_MODES,
  TaxMode,
} from '../data/shopeeFees';
import {
  CalculationResult,
  CalculatorInput,
  formatPercent,
  formatRupiah,
  generateMarginSensitivity,
  getEffectiveRates,
} from '../utils/calculator';
import { CurrencyInput } from './CurrencyInput';

interface CalculatorViewProps {
  input: CalculatorInput;
  result: CalculationResult;
  onChange: (updater: (prev: CalculatorInput) => CalculatorInput) => void;
  onReset: () => void;
  onSaveSku: () => void;
  onGoToComparison: () => void;
}

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  input,
  result,
  onChange,
  onReset,
  onSaveSku,
  onGoToComparison,
}) => {
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const [catGroupFilter, setCatGroupFilter] = useState<CategoryGroup | 'ALL'>('ALL');
  const [showAdvancedCosts, setShowAdvancedCosts] = useState(
    input.adsAcosPercent > 0 ||
      input.affiliatePercent > 0 ||
      input.sellerVoucherFixed > 0 ||
      input.autoTopUpPromoFixed > 0 ||
      (input.sellerShippingCostFixed || 0) > 0
  );
  const [copiedPrice, setCopiedPrice] = useState(false);
  const [showTaxGuide, setShowTaxGuide] = useState(false);

  const selectedCategory = useMemo(
    () => getCategoryById(input.categoryId),
    [input.categoryId]
  );

  const autoDetection = useMemo(
    () =>
      detectCategoryFromProductName(
        input.productName,
        input.shopType,
        input.categoryId
      ),
    [input.productName, input.shopType, input.categoryId]
  );

  const shopGroupLabel = useMemo(
    () => getShopGroupDisplayLabel(selectedCategory, input.shopType),
    [selectedCategory, input.shopType]
  );

  const effectiveRates = useMemo(() => getEffectiveRates(input), [input]);

  const filteredCategories = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    return PRODUCT_CATEGORIES.filter((cat) => {
      if (catGroupFilter !== 'ALL' && cat.group !== catGroupFilter) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.examples.toLowerCase().includes(q) ||
        cat.mallTierLabel.toLowerCase().includes(q) ||
        `kategori ${cat.group.toLowerCase()}`.includes(q)
      );
    });
  }, [catSearch, catGroupFilter]);

  const sensitivityRows = useMemo(
    () => generateMarginSensitivity(input, [10, 15, 20, 25, 30, 35]),
    [input]
  );

  const shopMeta = SHOP_TYPES.find((s) => s.id === input.shopType) ?? SHOP_TYPES[0];
  const taxMeta = TAX_MODES[input.taxMode];

  const handleProductNameChange = (newName: string) => {
    onChange((prev) => {
      if (!prev.autoDetectCategory) {
        return { ...prev, productName: newName };
      }
      const detected = detectCategoryFromProductName(
        newName,
        prev.shopType,
        prev.categoryId
      );
      if (detected.matched) {
        return {
          ...prev,
          productName: newName,
          categoryId: detected.category.id,
          productSize: detected.detectedSize,
          useCustomAdminRate: false,
          useCustomGoxRate: false,
        };
      }
      return { ...prev, productName: newName };
    });
  };

  const handleApplySampleProduct = (sampleName: string, sampleHpp: number) => {
    onChange((prev) => {
      const detected = detectCategoryFromProductName(
        sampleName,
        prev.shopType,
        prev.categoryId
      );
      return {
        ...prev,
        productName: sampleName,
        hpp: sampleHpp,
        autoDetectCategory: true,
        categoryId: detected.category.id,
        productSize: detected.detectedSize,
        useCustomAdminRate: false,
        useCustomGoxRate: false,
      };
    });
  };

  const handleCopyPrice = () => {
    if (!result.feasible || result.sellingPrice <= 0) return;
    navigator.clipboard?.writeText(String(Math.round(result.sellingPrice)));
    setCopiedPrice(true);
    setTimeout(() => setCopiedPrice(false), 1800);
  };

  // Composition bar segments (% of Selling Price)
  const composition = useMemo(() => {
    const P = result.sellingPrice;
    if (!result.feasible || P <= 0) {
      return { modalPct: 0, shopeePct: 0, taxPct: 0, profitPct: 0 };
    }
    const modalPct = Math.min(100, Math.max(0, (result.totalModal / P) * 100));
    const shopeeAndAds = result.totalShopeeDeductions + result.adsFee.amount;
    const shopeePct = Math.min(100, Math.max(0, (shopeeAndAds / P) * 100));
    const taxPct = Math.min(100, Math.max(0, (result.totalTaxBurden / P) * 100));
    const profitPct = Math.max(0, (result.netProfit / P) * 100);
    const sum = modalPct + shopeePct + taxPct + profitPct;
    const scale = sum > 0 ? 100 / sum : 1;
    return {
      modalPct: modalPct * scale,
      shopeePct: shopeePct * scale,
      taxPct: taxPct * scale,
      profitPct: profitPct * scale,
    };
  }, [result]);

  // Health state with explicit text + icon (never color alone)
  const profitStatus = useMemo(() => {
    if (!result.feasible) {
      return {
        label: 'Target Tidak Tercapai',
        colorClass: 'text-red-700',
        dotType: 'error' as const,
      };
    }
    if (result.netProfit < 0) {
      return {
        label: 'Rugi / Boncos',
        colorClass: 'text-red-700',
        dotType: 'error' as const,
      };
    }
    if (result.netMarginPercent < 10) {
      return {
        label: 'Margin Tipis (<10%)',
        colorClass: 'text-amber-700',
        dotType: 'warning' as const,
      };
    }
    return {
      label: 'Margin Sehat',
      colorClass: 'text-emerald-700',
      dotType: 'good' as const,
    };
  }, [result]);

  // Recommended strikethrough prices for showcase discounts
  const discountShowcase = useMemo(() => {
    const P = result.sellingPrice;
    if (!result.feasible || P <= 0) return [];
    return [15, 25, 40].map((disc) => {
      const rawBefore = P / (1 - disc / 100);
      const roundedBefore = Math.ceil(rawBefore / 1000) * 1000;
      return { disc, beforePrice: roundedBefore };
    });
  }, [result.feasible, result.sellingPrice]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Configuration Workbench */}
      <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {/* Section 1: Mode Switcher & Product Name */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Parameter Perhitungan
            </h2>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
          </div>

          {/* Calculation Mode Segmented Control */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({ ...prev, calcMode: 'find_price' }))
              }
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap ${
                input.calcMode === 'find_price'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cari Harga Ideal
            </button>
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  calcMode: 'check_margin',
                  manualSellingPrice:
                    prev.manualSellingPrice > 0
                      ? prev.manualSellingPrice
                      : Math.round(result.sellingPrice || 100000),
                }))
              }
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap ${
                input.calcMode === 'check_margin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Cek Margin Harga
            </button>
          </div>

          {/* Product Name with Automatic Category & Size Detection */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="product-name"
                className="block text-xs font-medium text-slate-600"
              >
                Nama Produk / SKU
              </label>
              <span className="text-[11px] font-medium text-slate-500">
                {input.autoDetectCategory
                  ? 'Deteksi kategori otomatis aktif'
                  : 'Mode kategori manual'}
              </span>
            </div>
            <input
              id="product-name"
              type="text"
              value={input.productName}
              onChange={(e) => handleProductNameChange(e.target.value)}
              placeholder="Ketik nama barang (misal: Gamis Linen, iPhone 15, Susu Formula, Kulkas)..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#EE4D2D] focus:ring-2 focus:ring-orange-100 transition-colors"
            />
            {/* Inline quick-try examples (unboxed text links with typographic separators) */}
            <div className="mt-1.5 flex items-center flex-wrap gap-x-1.5 gap-y-1 text-[11px] text-slate-500">
              <span className="text-slate-400">Coba cepat:</span>
              {SAMPLE_PRODUCT_PROMPTS.map((sample, idx) => (
                <React.Fragment key={sample.label}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() =>
                      handleApplySampleProduct(sample.name, sample.hpp)
                    }
                    className="text-slate-600 hover:text-[#D73A1B] hover:underline transition-colors whitespace-nowrap"
                  >
                    {sample.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Section 2: Tipe Toko & Kategori Barang (Saling Terhubung Otomatis) */}
        <div className="p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="block text-xs font-medium text-slate-600">
                Tipe Toko Shopee
              </span>
              <span className="text-[11px] text-slate-500">
                {shopMeta.policySummary}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {SHOP_TYPES.map((shop) => {
                const active = input.shopType === shop.id;
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => {
                        const detected = prev.autoDetectCategory
                          ? detectCategoryFromProductName(
                              prev.productName,
                              shop.id,
                              prev.categoryId
                            )
                          : null;
                        return {
                          ...prev,
                          shopType: shop.id,
                          categoryId:
                            detected && detected.matched
                              ? detected.category.id
                              : prev.categoryId,
                          productSize:
                            detected && detected.matched
                              ? detected.detectedSize
                              : prev.productSize,
                          useCustomAdminRate: false,
                          useCustomGoxRate: false,
                        };
                      })
                    }
                    className={`px-2.5 py-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap ${
                      active
                        ? 'bg-[#EE4D2D] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {shop.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">{shopMeta.description}</p>
          </div>

          {/* Searchable Product Category Picker + Auto-Detection Sync */}
          <div className="relative">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-medium text-slate-600">
                Jenis Barang & Klasifikasi Kategori ({shopMeta.shortLabel})
              </label>
              {!input.autoDetectCategory && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => {
                      const detected = detectCategoryFromProductName(
                        prev.productName,
                        prev.shopType,
                        prev.categoryId
                      );
                      return {
                        ...prev,
                        autoDetectCategory: true,
                        categoryId: detected.matched
                          ? detected.category.id
                          : prev.categoryId,
                        productSize: detected.matched
                          ? detected.detectedSize
                          : prev.productSize,
                        useCustomAdminRate: false,
                        useCustomGoxRate: false,
                      };
                    })
                  }
                  className="text-[11px] font-semibold text-[#D73A1B] hover:underline whitespace-nowrap"
                >
                  Aktifkan Auto-Deteksi
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCatDropdownOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left hover:border-slate-300 focus:border-[#EE4D2D] focus:ring-2 focus:ring-orange-100 outline-none transition-colors"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">
                  {selectedCategory.name}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-[#D73A1B]">
                    {shopGroupLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Admin {formatPercent(selectedCategory.adminRate[input.shopType], 2)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    GO XTRA{' '}
                    {formatPercent(
                      selectedCategory.goxRate[input.productSize][input.shopType],
                      1
                    )}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                  catDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {catDropdownOpen && (
              <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden">
                <div className="p-2.5 border-b border-slate-100 space-y-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      placeholder="Cari jenis barang (misal: gamis, laptop, skincare, emas)..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-slate-200 outline-none focus:border-[#EE4D2D]"
                      autoFocus
                    />
                  </div>
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {(['ALL', 'A', 'B', 'C', 'D', 'E'] as const).map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => setCatGroupFilter(grp)}
                        className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                          catGroupFilter === grp
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {grp === 'ALL' ? 'Semua' : `Kat. ${grp}`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                  {filteredCategories.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      Kategori tidak ditemukan. Coba kata kunci lain.
                    </div>
                  ) : (
                    filteredCategories.map((cat) => {
                      const isSelected = cat.id === input.categoryId;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            onChange((prev) => ({
                              ...prev,
                              categoryId: cat.id,
                              autoDetectCategory: false,
                              productSize: cat.defaultSize,
                              useCustomAdminRate: false,
                              useCustomGoxRate: false,
                            }));
                            setCatDropdownOpen(false);
                            setCatSearch('');
                          }}
                          className={`w-full px-3 py-2.5 text-left hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 ${
                            isSelected ? 'bg-orange-50/60' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900">
                              {cat.name}
                            </div>
                            <div className="text-xs text-slate-500 truncate mt-0.5">
                              {input.shopType === 'mall'
                                ? `${cat.mallTierLabel} · ${cat.examples}`
                                : cat.examples}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-semibold text-[#D73A1B] whitespace-nowrap">
                              Kat. {cat.group}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-600">
                              {formatPercent(cat.adminRate[input.shopType], 2)}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
            <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
              {input.autoDetectCategory && autoDetection.matched ? (
                <>
                  Terdeteksi otomatis dari kata kunci{' '}
                  <span className="font-semibold text-slate-700">
                    &ldquo;{autoDetection.matchedKeyword}&rdquo;
                  </span>{' '}
                  · Tarif disesuaikan untuk toko{' '}
                  <span className="font-semibold text-slate-700">
                    {shopMeta.shortLabel}
                  </span>
                  .
                </>
              ) : input.autoDetectCategory && !autoDetection.matched ? (
                <>
                  Ketik jenis barang pada Nama Produk/SKU untuk deteksi otomatis, atau
                  pilih kategori di atas. ({CATEGORY_GROUP_META[selectedCategory.group].summary})
                </>
              ) : (
                <>
                  Kategori dipilih manual · Tarif tetap mengikuti kebijakan{' '}
                  <span className="font-semibold text-slate-700">
                    {shopMeta.shortLabel}
                  </span>
                  .
                </>
              )}
            </p>
          </div>

          {/* Ukuran Barang (Mempengaruhi Tarif & Cap Gratis Ongkir XTRA) */}
          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1.5">
              Karakteristik Ukuran Paket (Tarif Gratis Ongkir XTRA)
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    productSize: 'standard',
                    useCustomGoxRate: false,
                  }))
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                  input.productSize === 'standard'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ukuran Biasa (Maks Rp40rb)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    productSize: 'special',
                    useCustomGoxRate: false,
                  }))
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                  input.productSize === 'special'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ukuran Khusus (Maks Rp50rb)
              </button>
            </div>
          </div>
        </div>

        {/* Section 3: HPP & Biaya Tetap */}
        <div className="p-5 space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Modal Produk (HPP) & Biaya Tetap
          </h3>

          <div>
            <label
              htmlFor="hpp-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              HPP / Harga Modal per Pcs
            </label>
            <CurrencyInput
              id="hpp-input"
              value={input.hpp}
              onChange={(val) => onChange((prev) => ({ ...prev, hpp: val }))}
              placeholder="68.000"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="packing-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Biaya Packing / Pcs
              </label>
              <CurrencyInput
                id="packing-input"
                value={input.packingCost}
                onChange={(val) =>
                  onChange((prev) => ({ ...prev, packingCost: val }))
                }
                placeholder="2.500"
              />
            </div>
            <div>
              <label
                htmlFor="other-cost-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Operasional Lain / Pcs
              </label>
              <CurrencyInput
                id="other-cost-input"
                value={input.otherFixedCost}
                onChange={(val) =>
                  onChange((prev) => ({ ...prev, otherFixedCost: val }))
                }
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Program & Potongan Marketplace Shopee */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-900">
              Potongan & Program Shopee
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Admin: {formatPercent(effectiveRates.adminRate, 2)}
            </span>
          </div>

          {/* Biaya Admin Override Toggle */}
          <div className="flex items-center justify-between gap-3 py-1">
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={input.useCustomAdminRate}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    useCustomAdminRate: e.target.checked,
                    customAdminRate: selectedCategory.adminRate[prev.shopType],
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 accent-[#EE4D2D]"
              />
              <span>Sesuaikan tarif admin manual (%)</span>
            </label>
            {input.useCustomAdminRate && (
              <div className="flex items-center w-24 rounded-md border border-slate-200 px-2 py-1 focus-within:border-[#EE4D2D]">
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  max="50"
                  value={input.customAdminRate}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      customAdminRate: Math.max(0, parseFloat(e.target.value) || 0),
                    }))
                  }
                  className="w-full text-xs font-mono tabular-nums text-right outline-none"
                />
                <span className="text-xs text-slate-400 ml-1">%</span>
              </div>
            )}
          </div>

          {/* Gratis Ongkir XTRA */}
          <div className="space-y-2 pt-1">
            <div className="flex items-start justify-between gap-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={input.enableGox}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, enableGox: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#EE4D2D]"
                />
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Program Gratis Ongkir XTRA
                  </div>
                  <div className="text-xs text-slate-500">
                    Tarif otomatis {formatPercent(effectiveRates.goxRate, 2)} · Maks{' '}
                    {formatRupiah(GOX_CAPS[input.productSize])}/item
                  </div>
                </div>
              </label>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 shrink-0 mt-0.5">
                {input.enableGox ? formatPercent(effectiveRates.goxRate, 2) : '0%'}
              </span>
            </div>

            {input.enableGox && (
              <div className="pl-6 flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={input.useCustomGoxRate}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        useCustomGoxRate: e.target.checked,
                        customGoxRate:
                          selectedCategory.goxRate[prev.productSize][prev.shopType],
                      }))
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#EE4D2D]"
                  />
                  <span>Ubah % Gratis Ongkir manual</span>
                </label>
                {input.useCustomGoxRate && (
                  <div className="flex items-center w-24 rounded-md border border-slate-200 px-2 py-1 focus-within:border-[#EE4D2D]">
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="30"
                      value={input.customGoxRate}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          customGoxRate: Math.max(0, parseFloat(e.target.value) || 0),
                        }))
                      }
                      className="w-full text-xs font-mono tabular-nums text-right outline-none"
                    />
                    <span className="text-xs text-slate-400 ml-1">%</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Promo XTRA Selector */}
          <div className="space-y-1.5 pt-1">
            <span className="block text-xs font-medium text-slate-600">
              Program Promo XTRA (Cashback XTRA)
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['none', 'xtra', 'xtra_plus'] as PromoXtraType[]).map((pt) => {
                const active = input.promoXtra === pt;
                return (
                  <button
                    key={pt}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, promoXtra: pt }))
                    }
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {pt === 'none'
                      ? 'Tidak Ikut'
                      : pt === 'xtra'
                      ? 'XTRA (4,5%)'
                      : 'XTRA+ (6,5%)'}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500">
              {PROMO_XTRA_CONFIG[input.promoXtra].description}
            </p>
          </div>

          {/* Live XTRA & Biaya Proses Pesanan */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-start justify-between gap-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={input.enableLiveXtra}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      enableLiveXtra: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#EE4D2D]"
                />
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Shopee Live XTRA
                  </div>
                  <div className="text-xs text-slate-500">
                    {input.promoXtra !== 'none'
                      ? `Diskon tarif ${LIVE_XTRA_CONFIG.discountedRate}% (ikut Promo XTRA) · Maks Rp40.000`
                      : `Tarif standar ${LIVE_XTRA_CONFIG.standardRate}% · Maks Rp40.000`}
                  </div>
                </div>
              </label>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 shrink-0 mt-0.5">
                {input.enableLiveXtra
                  ? formatPercent(effectiveRates.liveRate, 1)
                  : '0%'}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={input.includeOrderProcessingFee}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      includeOrderProcessingFee: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#EE4D2D]"
                />
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Biaya Proses Pesanan (Flat)
                  </div>
                  <div className="text-xs text-slate-500">
                    Rp1.250 per pesanan selesai (dibagi rata-rata qty/order)
                  </div>
                </div>
              </label>
              {input.includeOrderProcessingFee && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs text-slate-500">Qty:</span>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={input.avgQtyPerOrder}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        avgQtyPerOrder: Math.max(1, parseInt(e.target.value, 10) || 1),
                      }))
                    }
                    className="w-12 rounded border border-slate-200 px-1.5 py-0.5 text-xs font-mono tabular-nums text-center outline-none focus:border-[#EE4D2D]"
                    aria-label="Rata-rata jumlah barang per pesanan"
                  />
                </div>
              )}
            </div>

            {input.shopType === 'mall' && (
              <div className="flex items-start justify-between gap-3 pt-1">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Biaya Pembayaran (Khusus Shopee Mall)
                  </div>
                  <div className="text-xs text-slate-500">
                    Otomatis aktif untuk Mall · Maks{' '}
                    {formatRupiah(MALL_PAYMENT_FEE_CONFIG.cap)}/item
                  </div>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#D73A1B] shrink-0 mt-0.5">
                  {formatPercent(MALL_PAYMENT_FEE_CONFIG.rate, 2)}
                </span>
              </div>
            )}
          </div>

          {/* Collapsible Marketing Costs: Ads, Affiliate, Voucher, Auto Top-Up */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAdvancedCosts((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-slate-900 py-1"
            >
              <span className="inline-flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                Iklan (ACOS), Affiliate, Voucher & Isi Saldo Otomatis
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  showAdvancedCosts ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showAdvancedCosts && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="acos-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Alokasi Iklan / ACOS (%)
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                    <input
                      id="acos-input"
                      type="number"
                      step="0.5"
                      min="0"
                      max="60"
                      value={input.adsAcosPercent}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          adsAcosPercent: Math.max(
                            0,
                            parseFloat(e.target.value) || 0
                          ),
                        }))
                      }
                      className="w-full text-sm font-mono tabular-nums outline-none"
                    />
                    <span className="text-xs text-slate-400 ml-1">%</span>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="aff-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Komisi Affiliate (%)
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                    <input
                      id="aff-input"
                      type="number"
                      step="0.5"
                      min="0"
                      max="40"
                      value={input.affiliatePercent}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          affiliatePercent: Math.max(
                            0,
                            parseFloat(e.target.value) || 0
                          ),
                        }))
                      }
                      className="w-full text-sm font-mono tabular-nums outline-none"
                    />
                    <span className="text-xs text-slate-400 ml-1">%</span>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="voucher-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Voucher Toko (Rp)
                  </label>
                  <CurrencyInput
                    id="voucher-input"
                    value={input.sellerVoucherFixed}
                    onChange={(val) =>
                      onChange((prev) => ({ ...prev, sellerVoucherFixed: val }))
                    }
                    placeholder="0"
                  />
                </div>
                <div>
                  <label
                    htmlFor="autotopup-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Isi Saldo Iklan Otomatis (Rp)
                  </label>
                  <CurrencyInput
                    id="autotopup-input"
                    value={input.autoTopUpPromoFixed}
                    onChange={(val) =>
                      onChange((prev) => ({ ...prev, autoTopUpPromoFixed: val }))
                    }
                    placeholder="0"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="seller-shipping-input"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Ongkir / Selisih Berat Ditanggung Penjual (Rp/pesanan — isi 0 jika ditanggung pembeli)
                  </label>
                  <CurrencyInput
                    id="seller-shipping-input"
                    value={input.sellerShippingCostFixed || 0}
                    onChange={(val) =>
                      onChange((prev) => ({ ...prev, sellerShippingCostFixed: val }))
                    }
                    placeholder="0"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 5: Pajak PPN Otomatis */}
        <div className="p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900">
              Pajak PPN &amp; PPh Otomatis
            </h3>
            <button
              type="button"
              onClick={() => setShowTaxGuide((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#D73A1B] hover:text-[#EE4D2D] whitespace-nowrap"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>
                {showTaxGuide ? 'Tutup panduan' : 'Bingung pilih yang mana?'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(['non_pkp', 'pkp_11', 'pkp_12'] as TaxMode[]).map((tm) => {
              const active = input.taxMode === tm;
              return (
                <button
                  key={tm}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, taxMode: tm }))
                  }
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {TAX_MODES[tm].shortLabel}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {taxMeta.description}
          </p>

          {showTaxGuide && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/90 p-3.5 space-y-2 text-xs text-slate-600 leading-relaxed">
              <div className="font-semibold text-slate-900">
                Ketentuan PPN di Shopee (Mengikuti status pajak usaha Anda di DJP):
              </div>
              <ul className="space-y-1.5 list-disc pl-4">
                <li>
                  <span className="font-semibold text-slate-800">
                    PPN atas Biaya Shopee (11%):
                  </span>{' '}
                  Sudah otomatis termasuk di tarif Biaya Admin &amp; Layanan untuk semua penjual.
                </li>
                <li>
                  <span className="font-semibold text-slate-800">
                    Pilih Non-PKP (0%):
                  </span>{' '}
                  Jika usaha belum PKP (umumnya omzet di bawah Rp4,8 Miliar/tahun).
                </li>
                <li>
                  <span className="font-semibold text-slate-800">
                    Pilih PKP · PPN 11%:
                  </span>{' '}
                  Jika usaha sudah PKP &amp; menjual barang umum non-mewah (disetor sendiri ke DJP, tidak dipotong saldo Shopee).
                </li>
                <li>
                  <span className="font-semibold text-slate-800">
                    Pilih PKP · PPN 12%:
                  </span>{' '}
                  Khusus PKP yang menjual barang mewah objek PPnBM.
                </li>
              </ul>
            </div>
          )}

          {input.taxMode !== 'non_pkp' && (
            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={input.hppIncludesPpnInput}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    hppIncludesPpnInput: e.target.checked,
                  }))
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#EE4D2D]"
              />
              <div className="text-xs text-slate-600 leading-relaxed">
                <span className="font-medium text-slate-900">
                  Kreditkan PPN Masukan dari HPP
                </span>
                <span className="block text-slate-500 mt-0.5">
                  Aktifkan jika pembelian modal/supplier Anda memakai Faktur Pajak
                  sehingga PPN yang disetor = PPN Keluaran dikurangi PPN Masukan.
                </span>
              </div>
            </label>
          )}

          {/* PPh Pasal 22 Marketplace 0,5% (PMK 37/2025 — Berlaku untuk PKP & Non-PKP omzet > Rp500jt/thn) */}
          <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={input.includePph22}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  includePph22: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#EE4D2D]"
            />
            <div className="text-xs text-slate-600 leading-relaxed">
              <span className="font-medium text-slate-900">
                Pungutan PPh Pasal 22 Marketplace 0,5% (PMK 37/2025)
              </span>
              <span className="block text-slate-500 mt-0.5">
                {input.taxMode !== 'non_pkp'
                  ? `Dipotong langsung Shopee sebesar 0,5% × DPP (Harga ÷ ${(1 + TAX_MODES[input.taxMode].ppnRate / 100).toLocaleString('id-ID')}). Nonaktifkan jika memiliki SKB.`
                  : 'Dipotong langsung Shopee 0,5% × Harga Bruto (omzet > Rp500 jt/tahun). Nonaktifkan jika omzet ≤ Rp500 jt & sudah unggah Surat Pernyataan.'}
              </span>
            </div>
          </label>
        </div>

        {/* Section 6: Target Keuntungan OR Harga Jual Manual */}
        <div className="p-5 space-y-4">
          {input.calcMode === 'find_price' ? (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-900">
                  Target Margin Keuntungan
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'margin_price', label: 'Margin % Harga' },
                    { id: 'markup_hpp', label: 'Markup % HPP' },
                    { id: 'fixed_profit', label: 'Profit (Rp)' },
                  ] as { id: MarginMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({ ...prev, marginMode: m.id }))
                    }
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                      input.marginMode === m.id
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {input.marginMode === 'margin_price' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="target-margin-pct"
                      className="text-xs font-medium text-slate-600"
                    >
                      Target Margin Bersih dari Harga Jual
                    </label>
                    <div className="flex items-center w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 focus-within:border-[#EE4D2D]">
                      <input
                        id="target-margin-pct"
                        type="number"
                        step="1"
                        min="0"
                        max="75"
                        value={input.targetMarginPercent}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            targetMarginPercent: Math.max(
                              0,
                              Math.min(75, parseFloat(e.target.value) || 0)
                            ),
                          }))
                        }
                        className="w-full text-sm font-mono tabular-nums font-semibold text-right outline-none"
                      />
                      <span className="text-xs text-slate-400 ml-1">%</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    step="1"
                    value={Math.min(50, Math.max(5, input.targetMarginPercent))}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        targetMarginPercent: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full shopee-range"
                    aria-label="Slider target margin persen"
                  />
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                    <span>5%</span>
                    <span>15%</span>
                    <span>25%</span>
                    <span>35%</span>
                    <span>50%</span>
                  </div>
                </div>
              )}

              {input.marginMode === 'markup_hpp' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="target-markup-pct"
                      className="text-xs font-medium text-slate-600"
                    >
                      Target Laba Bersih (% dari HPP)
                    </label>
                    <div className="flex items-center w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 focus-within:border-[#EE4D2D]">
                      <input
                        id="target-markup-pct"
                        type="number"
                        step="5"
                        min="0"
                        max="300"
                        value={input.targetMarkupPercent}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            targetMarkupPercent: Math.max(
                              0,
                              parseFloat(e.target.value) || 0
                            ),
                          }))
                        }
                        className="w-full text-sm font-mono tabular-nums font-semibold text-right outline-none"
                      />
                      <span className="text-xs text-slate-400 ml-1">%</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="150"
                    step="5"
                    value={Math.min(150, Math.max(10, input.targetMarkupPercent))}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        targetMarkupPercent: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full shopee-range"
                    aria-label="Slider target markup HPP"
                  />
                </div>
              )}

              {input.marginMode === 'fixed_profit' && (
                <div>
                  <label
                    htmlFor="target-profit-fixed"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Target Laba Bersih Nominal per Pcs
                  </label>
                  <CurrencyInput
                    id="target-profit-fixed"
                    value={input.targetProfitFixed}
                    onChange={(val) =>
                      onChange((prev) => ({ ...prev, targetProfitFixed: val }))
                    }
                    placeholder="25.000"
                  />
                </div>
              )}

              {/* Pembulatan Harga Psikologis */}
              <div className="pt-1">
                <span className="block text-xs font-medium text-slate-600 mb-1.5">
                  Pembulatan Harga Jual
                </span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'none', label: 'Pas' },
                      { id: '100', label: 'Rp100' },
                      { id: '500', label: 'Rp500' },
                      { id: '900', label: '...900' },
                    ] as { id: RoundingMode; label: string }[]
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({ ...prev, roundingMode: r.id }))
                      }
                      className={`px-2 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                        input.roundingMode === r.id
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-900">
                Harga Jual Tayang (Mode Cek Margin)
              </h3>
              <div>
                <label
                  htmlFor="manual-price-input"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Masukkan Harga Jual Anda atau Kompetitor
                </label>
                <CurrencyInput
                  id="manual-price-input"
                  value={input.manualSellingPrice}
                  onChange={(val) =>
                    onChange((prev) => ({ ...prev, manualSellingPrice: val }))
                  }
                  placeholder="149.900"
                />
              </div>
              <p className="text-xs text-slate-500">
                Sistem langsung menghitung dana cair ke Saldo Penjual, potongan
                marketplace, pajak PPN, dan sisa laba bersih aktual Anda.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Live Financial Dashboard */}
      <div className="xl:col-span-7 space-y-6">
        {/* 1. Focal Result Card */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6">
            {/* Unboxed Metadata Kicker (Zero-Pill Rule) */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center flex-wrap gap-1.5">
                <span className="font-medium text-slate-700">
                  {shopGroupLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {input.productSize === 'standard'
                    ? 'Ukuran Biasa'
                    : 'Ukuran Khusus'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{taxMeta.shortLabel}</span>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 font-semibold ${profitStatus.colorClass}`}
              >
                {profitStatus.dotType === 'error' ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{profitStatus.label}</span>
              </div>
            </div>

            {!result.feasible ? (
              <div className="mt-5 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">
                      Harga jual tidak dapat diselesaikan
                    </p>
                    <p className="text-xs text-red-800 mt-1 leading-relaxed">
                      {result.infeasibleReason}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Focal Price Anchor */}
                <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {input.calcMode === 'find_price'
                        ? 'Rekomendasi Harga Jual Ideal'
                        : 'Simulasi Harga Jual Tayang'}
                    </p>
                    <div className="mt-1 flex items-baseline gap-3 flex-wrap">
                      <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                        {formatRupiah(result.sellingPrice)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPrice}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                      >
                        {copiedPrice ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Salin Harga</span>
                          </>
                        )}
                      </button>
                    </div>
                    {input.calcMode === 'find_price' &&
                      input.roundingMode !== 'none' && (
                        <p className="mt-1 text-xs text-slate-500">
                          Nilai kalkulasi presisi{' '}
                          <span className="font-mono tabular-nums font-medium text-slate-700">
                            {formatRupiah(result.sellingPriceRaw)}
                          </span>{' '}
                          sebelum pembulatan psikologis
                        </p>
                      )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onGoToComparison}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Bandingkan 3 Tipe Toko
                    </button>
                    <button
                      type="button"
                      onClick={onSaveSku}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#EE4D2D] hover:bg-[#D73A1B] rounded-lg transition-colors whitespace-nowrap"
                    >
                      Simpan SKU
                    </button>
                  </div>
                </div>

                {/* 4-Column KPI Strip */}
                <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-5">
                  <div>
                    <p className="text-xs text-slate-500">Laba Bersih / Pcs</p>
                    <p
                      className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                        result.netProfit < 0
                          ? 'text-red-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatRupiah(result.netProfit)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                      Margin {formatPercent(result.netMarginPercent, 1)} · ROI{' '}
                      {formatPercent(result.roiTotalModalPercent, 1)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Dana Cair Saldo Penjual
                    </p>
                    <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {formatRupiah(result.shopeePayout)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                      {result.sellingPrice > 0
                        ? formatPercent(
                            (result.shopeePayout / result.sellingPrice) * 100,
                            1
                          )
                        : '0%'}{' '}
                      dari harga jual
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Total Potongan & Pajak
                    </p>
                    <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#D73A1B]">
                      {formatRupiah(
                        result.totalShopeeDeductions +
                          result.adsFee.amount +
                          result.totalTaxBurden
                      )}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                      {formatPercent(result.totalFeePercentOfPrice, 1)} dari
                      omzet
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Harga Impas (BEP)
                    </p>
                    <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {formatRupiah(result.breakEvenPrice)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                      {result.breakEvenRoas !== null
                        ? `ROAS Impas ${result.breakEvenRoas.toFixed(2)}x`
                        : 'ROAS Impas —'}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 2. Stacked Proportion Bar (Komposisi Harga Jual) */}
          {result.feasible && result.sellingPrice > 0 && (
            <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-700">
                  Proporsi Komposisi Harga Jual
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  100% = {formatRupiah(result.sellingPrice)}
                </span>
              </div>

              {/* Clean Stacked Bar */}
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-200">
                {composition.modalPct > 0 && (
                  <div
                    style={{ width: `${composition.modalPct}%` }}
                    className="bg-slate-700 h-full transition-all duration-200"
                    title={`Modal HPP & Packing: ${formatPercent(composition.modalPct, 1)}`}
                  />
                )}
                {composition.shopeePct > 0 && (
                  <div
                    style={{ width: `${composition.shopeePct}%` }}
                    className="bg-[#EE4D2D] h-full transition-all duration-200"
                    title={`Potongan Shopee & Iklan: ${formatPercent(composition.shopeePct, 1)}`}
                  />
                )}
                {composition.taxPct > 0 && (
                  <div
                    style={{ width: `${composition.taxPct}%` }}
                    className="bg-blue-600 h-full transition-all duration-200"
                    title={`Pajak PPN/PPh: ${formatPercent(composition.taxPct, 1)}`}
                  />
                )}
                {composition.profitPct > 0 && (
                  <div
                    style={{ width: `${composition.profitPct}%` }}
                    className="bg-emerald-600 h-full transition-all duration-200"
                    title={`Laba Bersih: ${formatPercent(composition.profitPct, 1)}`}
                  />
                )}
              </div>

              {/* Compact 4-column Legend */}
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-xs bg-slate-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-slate-500 truncate">Modal & Packing</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatPercent(
                        (result.totalModal / result.sellingPrice) * 100,
                        1
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#EE4D2D] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-slate-500 truncate">Shopee & Iklan</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatPercent(
                        ((result.totalShopeeDeductions + result.adsFee.amount) /
                          result.sellingPrice) *
                          100,
                        1
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-slate-500 truncate">Pajak (PPN/PPh)</div>
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatPercent(
                        (result.totalTaxBurden / result.sellingPrice) * 100,
                        1
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-slate-500 truncate">Laba Bersih</div>
                    <div
                      className={`font-mono tabular-nums font-semibold ${
                        result.netProfit < 0
                          ? 'text-red-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatPercent(result.netMarginPercent, 1)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. Itemized Financial Breakdown Ledger */}
        {result.feasible && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Rincian Potongan Marketplace & Pajak PPN
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Alur perhitungan per pcs dari harga tayang hingga laba bersih aktual
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/50">
                    <th className="py-2.5 pl-6 pr-3">Komponen Biaya / Pendapatan</th>
                    <th className="py-2.5 px-3 text-right">Tarif</th>
                    <th className="py-2.5 pl-3 pr-6 text-right">Nominal (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  <tr className="font-semibold text-slate-900 bg-slate-50/30">
                    <td className="py-3 pl-6 pr-3">Harga Jual Tayang Shopee</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                      100,0%
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right font-mono tabular-nums">
                      {formatRupiah(result.sellingPrice)}
                    </td>
                  </tr>

                  {/* Shopee Platform Fees */}
                  <tr className="hover:bg-slate-50/60">
                    <td className="py-2.5 pl-6 pr-3 text-slate-700">
                      <div>Biaya Administrasi ({shopGroupLabel})</div>
                      <div className="text-xs text-slate-400">
                        Sudah termasuk PPN 11% biaya admin Shopee
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                      {formatPercent(result.adminFee.effectiveRate, 2)}
                    </td>
                    <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                      -{formatRupiah(result.adminFee.amount)}
                    </td>
                  </tr>

                  {input.includeOrderProcessingFee && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        Biaya Proses Pesanan
                        {input.avgQtyPerOrder > 1 && (
                          <span className="text-xs text-slate-400 ml-1.5">
                            ({formatRupiah(input.orderProcessingFee)} ÷ {input.avgQtyPerOrder} pcs)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        Flat
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.orderProcessingFeePerUnit)}
                      </td>
                    </tr>
                  )}

                  {result.sellerShippingCostPerUnit > 0 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        <div>Estimasi Subtotal Ongkos Kirim</div>
                        <div className="text-xs text-slate-400">
                          Ongkir / selisih berat ditanggung penjual
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        Flat
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.sellerShippingCostPerUnit)}
                      </td>
                    </tr>
                  )}

                  {result.paymentFee.nominalRate > 0 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        <div>Biaya Pembayaran (Shopee Mall)</div>
                        <div className="text-xs text-slate-400">
                          {result.paymentFee.capHit
                            ? `Batas maksimal ${formatRupiah(result.paymentFee.capAmount)}/item tercapai`
                            : `Tarif flat Shopee Mall · Maks ${formatRupiah(result.paymentFee.capAmount)}/item`}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        {result.paymentFee.capHit
                          ? `${formatPercent(result.paymentFee.effectiveRate, 2)} (Cap)`
                          : formatPercent(result.paymentFee.nominalRate, 2)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.paymentFee.amount)}
                      </td>
                    </tr>
                  )}

                  {input.enableGox && result.goxFee.nominalRate > 0 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        <div>
                          Biaya Gratis Ongkir XTRA —{' '}
                          {input.productSize === 'standard'
                            ? 'Ukuran Biasa'
                            : 'Ukuran Khusus'}{' '}
                          (Kategori {getEffectiveCategoryGroup(selectedCategory, input.shopType)})
                        </div>
                        <div className="text-xs text-slate-400">
                          {result.goxFee.capHit
                            ? `Batas maksimal ${formatRupiah(result.goxFee.capAmount)}/item tercapai (efektif ${formatPercent(result.goxFee.effectiveRate, 2)})`
                            : `Maks ${formatRupiah(result.goxFee.capAmount)}/item`}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        {result.goxFee.capHit
                          ? `${formatPercent(result.goxFee.effectiveRate, 2)} (Cap)`
                          : formatPercent(result.goxFee.nominalRate, 2)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.goxFee.amount)}
                      </td>
                    </tr>
                  )}

                  {input.promoXtra !== 'none' && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        <div>
                          Biaya Layanan {PROMO_XTRA_CONFIG[input.promoXtra].label}
                        </div>
                        <div className="text-xs text-slate-400">
                          {result.promoXtraFee.capHit
                            ? `Batas maksimal ${formatRupiah(result.promoXtraFee.capAmount)}/item tercapai`
                            : `Maks ${formatRupiah(result.promoXtraFee.capAmount)}/item`}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        {result.promoXtraFee.capHit
                          ? `${formatPercent(result.promoXtraFee.effectiveRate, 2)} (Cap)`
                          : formatPercent(result.promoXtraFee.nominalRate, 2)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.promoXtraFee.amount)}
                      </td>
                    </tr>
                  )}

                  {input.enableLiveXtra && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        <div>Biaya Layanan Shopee Live XTRA</div>
                        <div className="text-xs text-slate-400">
                          {result.liveXtraFee.capHit
                            ? `Batas maksimal ${formatRupiah(result.liveXtraFee.capAmount)}/item tercapai`
                            : `Maks ${formatRupiah(result.liveXtraFee.capAmount)}/item`}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        {formatPercent(result.liveXtraFee.effectiveRate, 2)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.liveXtraFee.amount)}
                      </td>
                    </tr>
                  )}

                  {input.affiliatePercent > 0 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        Komisi Shopee Affiliate
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        {formatPercent(result.affiliateFee.nominalRate, 1)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.affiliateFee.amount)}
                      </td>
                    </tr>
                  )}

                  {input.sellerVoucherFixed > 0 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        Voucher Toko Ditanggung Penjual
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        Flat
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.sellerVoucherFixed)}
                      </td>
                    </tr>
                  )}

                  {result.autoTopUpPromoFixed > 0 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        Biaya Promosi (Isi Saldo Otomatis dari Penghasilan)
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        Flat
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.autoTopUpPromoFixed)}
                      </td>
                    </tr>
                  )}

                  {input.includePph22 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        <div className="font-medium text-blue-800">
                          Pajak PPh Pasal 22 (Dipotong Langsung Shopee)
                        </div>
                        <div className="text-xs text-slate-400">
                          {input.taxMode !== 'non_pkp'
                            ? `0,50% × DPP ${formatRupiah(result.dpp)} (PMK 37/2025 PKP)`
                            : '0,50% × Harga Bruto (PMK 37/2025 Non-PKP)'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-blue-700">
                        {result.sellingPrice > 0
                          ? formatPercent(
                              (result.pph22 / result.sellingPrice) * 100,
                              2
                            )
                          : '0,50%'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-blue-800 font-medium">
                        -{formatRupiah(result.pph22)}
                      </td>
                    </tr>
                  )}

                  {/* Subtotal: Shopee Payout (Estimasi Total Penghasilan) */}
                  <tr className="bg-orange-50/40 font-semibold text-slate-900">
                    <td className="py-2.5 pl-6 pr-3">
                      Estimasi Total Penghasilan (Dana Cair Saldo Penjual)
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                      {result.sellingPrice > 0
                        ? formatPercent(
                            (result.shopeePayout / result.sellingPrice) * 100,
                            1
                          )
                        : '0%'}
                    </td>
                    <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums">
                      {formatRupiah(result.shopeePayout)}
                    </td>
                  </tr>

                  {/* HPP & Operational */}
                  <tr className="hover:bg-slate-50/60">
                    <td className="py-2.5 pl-6 pr-3 text-slate-700">
                      HPP Produk + Biaya Packing & Operasional
                      <span className="block text-xs text-slate-400">
                        HPP {formatRupiah(result.hpp)}
                        {result.packingCost > 0
                          ? ` · Packing ${formatRupiah(result.packingCost)}`
                          : ''}
                        {result.otherFixedCost > 0
                          ? ` · Lainnya ${formatRupiah(result.otherFixedCost)}`
                          : ''}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                      {result.sellingPrice > 0
                        ? formatPercent(
                            (result.totalModal / result.sellingPrice) * 100,
                            1
                          )
                        : '0%'}
                    </td>
                    <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                      -{formatRupiah(result.totalModal)}
                    </td>
                  </tr>

                  {input.adsAcosPercent > 0 && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        Alokasi Budget Iklan Shopee (ACOS)
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                        {formatPercent(result.adsFee.nominalRate, 1)}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                        -{formatRupiah(result.adsFee.amount)}
                      </td>
                    </tr>
                  )}

                  {/* Tax PPN Row (Disetor Penjual PKP ke Kas Negara di luar pemotongan Shopee) */}
                  {input.taxMode !== 'non_pkp' && (
                    <tr className="hover:bg-slate-50/60">
                      <td className="py-2.5 pl-6 pr-3 text-slate-700">
                        <div className="font-medium text-blue-800">
                          Pajak PPN {result.ppnRate}% Netto Disetor (PKP)
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 space-y-0.5 font-mono tabular-nums">
                          <div>
                            DPP: {formatRupiah(result.dpp)} · PPN Keluaran:{' '}
                            {formatRupiah(result.ppnOutput)}
                          </div>
                          {input.hppIncludesPpnInput && (
                            <div>
                              Kredit PPN Masukan (HPP): -
                              {formatRupiah(result.ppnInputCredit)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-blue-700">
                        {result.sellingPrice > 0
                          ? formatPercent(
                              (result.ppnNetPayable / result.sellingPrice) * 100,
                              2
                            )
                          : '0%'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-blue-800 font-medium">
                        -{formatRupiah(result.ppnNetPayable)}
                      </td>
                    </tr>
                  )}

                  {/* Final Net Profit Row */}
                  <tr
                    className={`font-bold ${
                      result.netProfit < 0
                        ? 'bg-red-50/70 text-red-800'
                        : 'bg-emerald-50/70 text-emerald-900'
                    }`}
                  >
                    <td className="py-3.5 pl-6 pr-3">
                      Laba Bersih Aktual per Pcs
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs">
                      {formatPercent(result.netMarginPercent, 2)}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right font-mono tabular-nums text-base">
                      {formatRupiah(result.netProfit)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 4. Sensitivity Matrix & Strikethrough Price Helper */}
        {result.feasible && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
            <div className="px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Matriks Sensitivitas Margin Keuntungan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik salah satu baris untuk langsung menerapkan target margin tersebut
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/50">
                    <th className="py-2.5 pl-6 pr-3">Target Margin</th>
                    <th className="py-2.5 px-3 text-right">Harga Jual Ideal</th>
                    <th className="py-2.5 px-3 text-right">Laba Bersih</th>
                    <th className="py-2.5 px-3 text-right">Total Potongan</th>
                    <th className="py-2.5 pl-3 pr-6 text-right">ROAS Impas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {sensitivityRows.map((row) => {
                    const isCurrent =
                      input.calcMode === 'find_price' &&
                      input.marginMode === 'margin_price' &&
                      Math.round(input.targetMarginPercent) === row.targetMargin;
                    return (
                      <tr
                        key={row.targetMargin}
                        onClick={() => {
                          if (!row.feasible) return;
                          onChange((prev) => ({
                            ...prev,
                            calcMode: 'find_price',
                            marginMode: 'margin_price',
                            targetMarginPercent: row.targetMargin,
                          }));
                        }}
                        className={`transition-colors ${
                          row.feasible ? 'cursor-pointer hover:bg-slate-50' : 'opacity-50'
                        } ${isCurrent ? 'bg-orange-50/70' : ''}`}
                      >
                        <td className="py-2.5 pl-6 pr-3 font-medium text-slate-900">
                          <span className="font-mono tabular-nums">
                            {row.targetMargin}%
                          </span>
                          {isCurrent && (
                            <span className="ml-2 text-xs font-semibold text-[#D73A1B]">
                              Aktif
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {row.feasible ? formatRupiah(row.sellingPrice) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                          {row.feasible ? formatRupiah(row.netProfit) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {row.feasible ? formatRupiah(row.totalDeductions) : '—'}
                        </td>
                        <td className="py-2.5 pl-3 pr-6 text-right font-mono tabular-nums text-slate-700">
                          {row.feasible && row.breakEvenRoas !== null
                            ? `${row.breakEvenRoas.toFixed(2)}x`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Strikethrough Discount Showcase */}
            {discountShowcase.length > 0 && (
              <div className="px-6 py-4 bg-slate-50/50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Rekomendasi Harga Coret (Promo Diskon Toko)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Agar harga akhir tetap di{' '}
                      <span className="font-mono tabular-nums font-medium text-slate-700">
                        {formatRupiah(result.sellingPrice)}
                      </span>{' '}
                      saat menampilkan diskon etalase
                    </p>
                  </div>
                  <div className="flex items-center flex-wrap gap-4 text-xs">
                    {discountShowcase.map((d) => (
                      <div key={d.disc} className="text-left sm:text-right">
                        <span className="text-slate-500">Diskon {d.disc}%</span>
                        <div className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatRupiah(d.beforePrice)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
