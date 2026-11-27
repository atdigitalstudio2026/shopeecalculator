import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  detectCategoryFromProductName,
  getCategoryById,
  getEffectiveCategoryGroup,
  getShopGroupDisplayLabel,
  GOX_CAPS,
  LIVE_XTRA_CONFIG,
  MALL_PAYMENT_FEE_CONFIG,
  PPH22_MARKETPLACE_CONFIG,
  PRODUCT_CATEGORIES,
  PROMO_XTRA_CONFIG,
  PromoXtraType,
  SHOP_TYPES,
  TAX_MODES,
  TaxMode,
} from '../data/shopeeFees';
import {
  CalculationResult,
  CalculatorInput,
  compareProgramScenarios,
  computePricing,
  formatNumber,
  formatPercent,
  formatRupiah,
  getEffectiveRates,
} from '../utils/calculator';

interface ReverseCalculatorViewProps {
  input: CalculatorInput;
  result: CalculationResult;
  onChange: React.Dispatch<React.SetStateAction<CalculatorInput>>;
  onReset: () => void;
  onSaveSku: () => void;
  onOpenForwardWithTarget: (targetMargin: number) => void;
}

const GROUP_ORDER: ('A' | 'B' | 'C' | 'D' | 'E')[] = ['A', 'B', 'C', 'D', 'E'];

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

export const ReverseCalculatorView: React.FC<ReverseCalculatorViewProps> = ({
  input,
  result,
  onChange,
  onReset,
  onSaveSku,
  onOpenForwardWithTarget,
}) => {
  const [showCustomRates, setShowCustomRates] = useState(
    input.useCustomAdminRate || input.useCustomGoxRate
  );
  const [showExtraCosts, setShowExtraCosts] = useState(
    input.packingCost > 0 || input.otherFixedCost > 0
  );
  const [showTaxGuide, setShowTaxGuide] = useState(false);
  const [sellerBearsShipping, setSellerBearsShipping] = useState(
    (input.sellerShippingCostFixed || 0) > 0
  );
  const [receiptScope, setReceiptScope] = useState<'unit' | 'order'>('unit');

  const qty = Math.max(1, input.avgQtyPerOrder || 1);
  const multiplier = receiptScope === 'order' ? qty : 1;

  const effectiveRates = useMemo(() => getEffectiveRates(input), [input]);
  const selectedCategory = useMemo(
    () => getCategoryById(input.categoryId),
    [input.categoryId]
  );
  const effectiveGroup = useMemo(
    () => getEffectiveCategoryGroup(selectedCategory, input.shopType),
    [selectedCategory, input.shopType]
  );
  const shopGroupLabel = useMemo(
    () => getShopGroupDisplayLabel(selectedCategory, input.shopType),
    [selectedCategory, input.shopType]
  );

  const autoDetection = useMemo(
    () => detectCategoryFromProductName(input.productName, input.shopType),
    [input.productName, input.shopType]
  );

  const programScenarios = useMemo(
    () => compareProgramScenarios(input, result.sellingPrice),
    [input, result.sellingPrice]
  );

  // Recommended selling price for 15% healthy margin if current margin is negative or thin
  const recommended15Result = useMemo(() => {
    if (result.netMarginPercent >= 15 || input.hpp <= 0) return null;
    return computePricing({
      ...input,
      calcMode: 'find_price',
      marginMode: 'margin_price',
      targetMarginPercent: 15,
      roundingMode: '500',
    });
  }, [input, result.netMarginPercent]);

  const handleProductNameChange = (nextName: string) => {
    onChange((prev) => {
      if (!prev.autoDetectCategory) {
        return { ...prev, productName: nextName };
      }
      const detected = detectCategoryFromProductName(nextName, prev.shopType);
      if (detected.matched) {
        return {
          ...prev,
          productName: nextName,
          categoryId: detected.category.id,
          productSize: detected.detectedSize,
          useCustomAdminRate: false,
          useCustomGoxRate: false,
        };
      }
      return { ...prev, productName: nextName };
    });
  };

  const handleShopTypeChange = (nextShop: CalculatorInput['shopType']) => {
    onChange((prev) => {
      if (prev.autoDetectCategory && prev.productName.trim()) {
        const detected = detectCategoryFromProductName(
          prev.productName,
          nextShop
        );
        if (detected.matched) {
          return {
            ...prev,
            shopType: nextShop,
            categoryId: detected.category.id,
            productSize: detected.detectedSize,
            useCustomAdminRate: false,
            useCustomGoxRate: false,
          };
        }
      }
      return {
        ...prev,
        shopType: nextShop,
        useCustomAdminRate: false,
        useCustomGoxRate: false,
      };
    });
  };

  const handleLoadKurmaExample = () => {
    onChange((prev) => ({
      ...prev,
      productName: 'Date Crown Kurma Khenaizi (1kg) dari UAE in Box',
      autoDetectCategory: true,
      shopType: 'mall',
      categoryId: 'kurma_bahan_pokok',
      productSize: 'standard',
      manualSellingPrice: 95000,
      hpp: 58000,
      packingCost: 2500,
      otherFixedCost: 0,
      avgQtyPerOrder: 1,
      includeOrderProcessingFee: true,
      enableGox: true,
      promoXtra: 'none',
      enableLiveXtra: true,
      useCustomAdminRate: false,
      useCustomGoxRate: false,
      sellerVoucherFixed: 0,
      affiliatePercent: 0,
      autoTopUpPromoFixed: 1055,
      sellerShippingCostFixed: 0,
      adsAcosPercent: 0,
      taxMode: 'pkp_11',
      hppIncludesPpnInput: true,
      includePph22: true,
    }));
    setSellerBearsShipping(false);
    setShowExtraCosts(true);
    setReceiptScope('unit');
  };

  // Health classification (semantic color + explicit icon + text label)
  const profitHealth = useMemo(() => {
    if (result.sellingPrice <= 0) {
      return {
        status: 'empty' as const,
        label: 'Masukkan harga jual untuk mulai analisa',
        textClass: 'text-slate-600',
        surfaceClass: 'bg-slate-50 border-slate-200',
        icon: AlertTriangle,
      };
    }
    if (result.netProfit < 0) {
      return {
        status: 'loss' as const,
        label: 'Rugi — Harga jual di bawah titik impas (BEP)',
        textClass: 'text-red-700',
        surfaceClass: 'bg-red-50/80 border-red-200',
        icon: ShieldAlert,
      };
    }
    if (result.netMarginPercent < 10) {
      return {
        status: 'thin' as const,
        label: 'Margin Tipis — Rentan tergerus iklan atau voucher',
        textClass: 'text-amber-700',
        surfaceClass: 'bg-amber-50/80 border-amber-200',
        icon: AlertTriangle,
      };
    }
    if (result.netMarginPercent < 20) {
      return {
        status: 'healthy' as const,
        label: 'Margin Sehat — Struktur biaya terjaga',
        textClass: 'text-emerald-700',
        surfaceClass: 'bg-emerald-50/70 border-emerald-200',
        icon: CheckCircle2,
      };
    }
    return {
      status: 'strong' as const,
      label: 'Sangat Sehat — Ruang promosi & iklan luas',
      textClass: 'text-emerald-700',
      surfaceClass: 'bg-emerald-50/70 border-emerald-200',
      icon: TrendingUp,
    };
  }, [result.sellingPrice, result.netProfit, result.netMarginPercent]);

  const HealthIcon = profitHealth.icon;

  // Composition bar shares
  const composition = useMemo(() => {
    const P = result.sellingPrice;
    if (P <= 0) {
      return { modalPct: 0, shopeePct: 0, taxPct: 0, profitPct: 0 };
    }
    const modalPct = Math.min(100, (result.totalModal / P) * 100);
    const shopeeAndAds = result.totalShopeeDeductions + result.adsFee.amount;
    const shopeePct = Math.min(100 - modalPct, (shopeeAndAds / P) * 100);
    const taxPct = Math.min(
      100 - modalPct - shopeePct,
      (result.totalTaxBurden / P) * 100
    );
    const profitPct = Math.max(0, 100 - modalPct - shopeePct - taxPct);
    return { modalPct, shopeePct, taxPct, profitPct };
  }, [result]);

  const totalShopeeWithPph22 = result.totalShopeeDeductions + result.pph22;
  const totalShopeeWithPph22Pct =
    result.sellingPrice > 0
      ? (totalShopeeWithPph22 / result.sellingPrice) * 100
      : 0;

  const totalServiceFees = result.promoXtraFee.amount + result.liveXtraFee.amount;
  const totalPromoDeductions =
    result.sellerVoucherFixed +
    result.affiliateFee.amount +
    result.autoTopUpPromoFixed;

  const groupedCategories = useMemo(() => {
    return GROUP_ORDER.map((grp) => ({
      group: grp,
      items: PRODUCT_CATEGORIES.filter(
        (c) => getEffectiveCategoryGroup(c, input.shopType) === grp
      ),
    })).filter((g) => g.items.length > 0);
  }, [input.shopType]);

  return (
    <div className="space-y-6">
      {/* Intro & Quick Actions Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Audit Potongan & Laba dari Harga Jual Aktif
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Masukkan harga jual di Shopee dan HPP Anda untuk melihat rincian potongan persis seperti Seller Centre serta sisa laba bersihnya.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleLoadKurmaExample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#EE4D2D]" />
            Muat Contoh Kurma Mall Rp95rb
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Reverse Input Controls */}
        <div className="xl:col-span-7 space-y-5">
          {/* Card 1: Harga Jual & HPP (Primary Focal Inputs) */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                1. Harga Jual & Modal Produk
              </h3>
              <span className="text-xs text-slate-500">
                Input per 1 pcs / unit
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Harga Jual Input */}
              <div>
                <label
                  htmlFor="rev-selling-price"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Harga Jual di Shopee (Rp)
                </label>
                <div className="flex items-center rounded-lg border-2 border-[#EE4D2D]/70 bg-orange-50/20 px-3 py-2.5 focus-within:border-[#EE4D2D] focus-within:bg-white transition-colors">
                  <span className="text-sm font-semibold text-[#D73A1B] mr-2 select-none">
                    Rp
                  </span>
                  <input
                    id="rev-selling-price"
                    type="text"
                    inputMode="numeric"
                    value={
                      input.manualSellingPrice > 0
                        ? formatNumber(input.manualSellingPrice)
                        : ''
                    }
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        manualSellingPrice: parseNumericInput(e.target.value),
                      }))
                    }
                    placeholder="95.000"
                    className="w-full bg-transparent text-lg font-bold font-mono tabular-nums text-slate-900 outline-none placeholder:text-slate-300"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Harga tayang setelah diskon produk (sebelum voucher toko)
                </p>
              </div>

              {/* HPP Input */}
              <div>
                <label
                  htmlFor="rev-hpp"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  Harga Pokok / HPP (Rp)
                </label>
                <div className="flex items-center rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus-within:border-[#EE4D2D] transition-colors">
                  <span className="text-sm font-medium text-slate-400 mr-2 select-none">
                    Rp
                  </span>
                  <input
                    id="rev-hpp"
                    type="text"
                    inputMode="numeric"
                    value={input.hpp > 0 ? formatNumber(input.hpp) : ''}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        hpp: parseNumericInput(e.target.value),
                      }))
                    }
                    placeholder="58.000"
                    className="w-full bg-transparent text-lg font-bold font-mono tabular-nums text-slate-900 outline-none placeholder:text-slate-300"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Modal beli / produksi per pcs
                </p>
              </div>
            </div>

            {/* Qty & Collapsible Packing/Other Modal */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setShowExtraCosts((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    Biaya Packing & Operasional (
                    <span className="font-mono tabular-nums">
                      {formatRupiah(input.packingCost + input.otherFixedCost)}
                    </span>
                    )
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                      showExtraCosts ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="rev-qty"
                    className="text-xs text-slate-600 whitespace-nowrap"
                  >
                    Qty per pesanan:
                  </label>
                  <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          avgQtyPerOrder: Math.max(1, (prev.avgQtyPerOrder || 1) - 1),
                        }))
                      }
                      className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                      aria-label="Kurangi jumlah barang"
                    >
                      −
                    </button>
                    <input
                      id="rev-qty"
                      type="number"
                      min="1"
                      max="999"
                      value={qty}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          avgQtyPerOrder: Math.max(
                            1,
                            parseInt(e.target.value, 10) || 1
                          ),
                        }))
                      }
                      className="w-12 py-1 text-center text-xs font-mono tabular-nums font-semibold text-slate-900 outline-none border-x border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          avgQtyPerOrder: (prev.avgQtyPerOrder || 1) + 1,
                        }))
                      }
                      className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                      aria-label="Tambah jumlah barang"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {showExtraCosts && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="rev-packing"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Biaya Packing / Bubble Wrap (Rp)
                    </label>
                    <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                      <span className="text-xs text-slate-400 mr-1.5">Rp</span>
                      <input
                        id="rev-packing"
                        type="text"
                        inputMode="numeric"
                        value={
                          input.packingCost > 0
                            ? formatNumber(input.packingCost)
                            : ''
                        }
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            packingCost: parseNumericInput(e.target.value),
                          }))
                        }
                        placeholder="0"
                        className="w-full text-sm font-mono tabular-nums text-slate-900 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="rev-other-cost"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Biaya Operasional Lainnya (Rp)
                    </label>
                    <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                      <span className="text-xs text-slate-400 mr-1.5">Rp</span>
                      <input
                        id="rev-other-cost"
                        type="text"
                        inputMode="numeric"
                        value={
                          input.otherFixedCost > 0
                            ? formatNumber(input.otherFixedCost)
                            : ''
                        }
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            otherFixedCost: parseNumericInput(e.target.value),
                          }))
                        }
                        placeholder="0"
                        className="w-full text-sm font-mono tabular-nums text-slate-900 outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Card 2: Tipe Toko & Kategori Produk */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                2. Tipe Toko & Kategori Produk
              </h3>
              <span className="text-xs text-slate-500">
                {shopGroupLabel}
              </span>
            </div>

            {/* Shop Type Segmented Selector */}
            <div>
              <span className="block text-xs font-medium text-slate-600 mb-2">
                Status Toko Shopee
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SHOP_TYPES.map((st) => {
                  const active = input.shopType === st.id;
                  const rateForShop = selectedCategory.adminRate[st.id];
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleShopTypeChange(st.id)}
                      className={`text-left rounded-lg border px-3 py-2.5 transition-colors ${
                        active
                          ? 'border-[#EE4D2D] bg-orange-50/60'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`text-xs sm:text-sm font-semibold truncate ${
                          active ? 'text-[#D73A1B]' : 'text-slate-900'
                        }`}
                      >
                        {st.shortLabel}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5 truncate">
                        Admin {formatPercent(rateForShop, 2)}
                        {st.id === 'mall' ? ' + 1,8%' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Product Name with Auto Category Detection */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="rev-product-name"
                  className="text-xs font-medium text-slate-700"
                >
                  Nama Produk / SKU
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={input.autoDetectCategory}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      onChange((prev) => {
                        if (checked && prev.productName.trim()) {
                          const det = detectCategoryFromProductName(
                            prev.productName,
                            prev.shopType
                          );
                          if (det.matched) {
                            return {
                              ...prev,
                              autoDetectCategory: true,
                              categoryId: det.category.id,
                              productSize: det.detectedSize,
                              useCustomAdminRate: false,
                              useCustomGoxRate: false,
                            };
                          }
                        }
                        return { ...prev, autoDetectCategory: checked };
                      });
                    }}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-[#EE4D2D]"
                  />
                  <span>Deteksi kategori otomatis</span>
                </label>
              </div>
              <input
                id="rev-product-name"
                type="text"
                value={input.productName}
                onChange={(e) => handleProductNameChange(e.target.value)}
                placeholder="Contoh: Date Crown Kurma Khenaizi 1kg, Kemeja Linen, TWS..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#EE4D2D] placeholder:text-slate-400"
              />
              {input.autoDetectCategory && autoDetection.matched && (
                <p className="text-xs text-slate-500 mt-1.5">
                  Terdeteksi dari kata kunci{' '}
                  <span className="font-medium text-slate-700">
                    "{autoDetection.matchedKeyword}"
                  </span>{' '}
                  · Kategori {effectiveGroup} · Admin{' '}
                  <span className="font-mono tabular-nums text-slate-700">
                    {formatPercent(effectiveRates.adminRate, 2)}
                  </span>
                </p>
              )}
            </div>

            {/* Category & Size Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-8">
                <label
                  htmlFor="rev-category"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Kategori Shopee (Kategori {effectiveGroup})
                </label>
                <select
                  id="rev-category"
                  value={input.categoryId}
                  onChange={(e) => {
                    const nextCat = getCategoryById(e.target.value);
                    onChange((prev) => ({
                      ...prev,
                      categoryId: e.target.value,
                      autoDetectCategory: false,
                      productSize: nextCat.defaultSize,
                      useCustomAdminRate: false,
                      useCustomGoxRate: false,
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#EE4D2D]"
                >
                  {groupedCategories.map((grp) => (
                    <optgroup
                      key={grp.group}
                      label={`Kategori ${grp.group}`}
                    >
                      {grp.items.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          [Kat. {getEffectiveCategoryGroup(cat, input.shopType)}] {cat.name} ({cat.adminRate[input.shopType]}%)
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4">
                <span className="block text-xs font-medium text-slate-600 mb-1">
                  Ukuran Barang (GO XTRA)
                </span>
                <div className="grid grid-cols-2 p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        productSize: 'standard',
                        useCustomGoxRate: false,
                      }))
                    }
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      input.productSize === 'standard'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Biasa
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
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      input.productSize === 'special'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Khusus
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Card 3: Program Seller yang Diikutsertakan */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                3. Program Seller & Potongan Shopee Aktif
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                Total {formatPercent(totalShopeeWithPph22Pct, 2)} dari harga jual
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {/* Row: Biaya Administrasi (Always Active) */}
              <div className="py-3 first:pt-0 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Biaya Administrasi (termasuk PPN 11%)
                  </div>
                  <div className="text-xs text-slate-500">
                    Wajib sesuai tipe toko & Kategori {effectiveGroup}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                    {formatPercent(effectiveRates.adminRate, 2)}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    -{formatRupiah(result.adminFee.amount)}
                  </div>
                </div>
              </div>

              {/* Row: Biaya Proses Pesanan Flat Rp1.250 */}
              <div className="py-3 flex items-start justify-between gap-3">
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
                      Biaya Proses Pesanan
                    </div>
                    <div className="text-xs text-slate-500">
                      Flat Rp1.250 per pesanan selesai
                      {qty > 1 ? ` (÷ ${qty} pcs = ${formatRupiah(result.orderProcessingFeePerUnit)}/pcs)` : ''}
                    </div>
                  </div>
                </label>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                    {input.includeOrderProcessingFee ? 'Rp1.250' : 'Rp0'}
                  </div>
                  {input.includeOrderProcessingFee && qty > 1 && (
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {formatRupiah(result.orderProcessingFeePerUnit)}/pcs
                    </div>
                  )}
                </div>
              </div>

              {/* Row: Biaya Pembayaran (Shopee Mall Exclusive) */}
              {input.shopType === 'mall' && (
                <div className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Biaya Pembayaran (Khusus Shopee Mall)
                    </div>
                    <div className="text-xs text-slate-500">
                      Otomatis aktif untuk Mall · Maks{' '}
                      {formatRupiah(MALL_PAYMENT_FEE_CONFIG.cap)}/item
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono tabular-nums font-semibold text-[#D73A1B]">
                      {formatPercent(MALL_PAYMENT_FEE_CONFIG.rate, 2)}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      -{formatRupiah(result.paymentFee.amount)}
                    </div>
                  </div>
                </div>
              )}

              {/* Row: Gratis Ongkir XTRA */}
              <div className="py-3 flex items-start justify-between gap-3">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={input.enableGox}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        enableGox: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#EE4D2D]"
                  />
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Program Gratis Ongkir XTRA
                    </div>
                    <div className="text-xs text-slate-500">
                      Ukuran {input.productSize === 'standard' ? 'Biasa' : 'Khusus'} (Kat. {effectiveGroup}) · Maks{' '}
                      {formatRupiah(GOX_CAPS[input.productSize])}/item
                    </div>
                  </div>
                </label>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                    {input.enableGox
                      ? formatPercent(effectiveRates.goxRate, 2)
                      : '0%'}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    -{formatRupiah(result.goxFee.amount)}
                  </div>
                </div>
              </div>

              {/* Row: Promo XTRA / XTRA+ */}
              <div className="py-3 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Program Promo XTRA / Cashback XTRA
                    </div>
                    <div className="text-xs text-slate-500">
                      {input.promoXtra !== 'none'
                        ? PROMO_XTRA_CONFIG[input.promoXtra].description
                        : 'Maks Rp60rb–Rp80rb/item'}{' '}
                      · Diskon Live XTRA jadi 2%
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                      {formatPercent(effectiveRates.promoRate, 1)}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      -{formatRupiah(result.promoXtraFee.amount)}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {(['none', 'xtra', 'xtra_plus'] as PromoXtraType[]).map(
                    (mode) => {
                      const cfg = PROMO_XTRA_CONFIG[mode];
                      const active = input.promoXtra === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({ ...prev, promoXtra: mode }))
                          }
                          className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                            active
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {cfg.label}
                          {cfg.rate > 0 ? ` ${cfg.rate}%` : ''}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Row: Shopee Live XTRA */}
              <div className="py-3 flex items-start justify-between gap-3">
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
                      Program Shopee Live XTRA
                    </div>
                    <div className="text-xs text-slate-500">
                      {input.promoXtra !== 'none'
                        ? `Tarif diskon ${LIVE_XTRA_CONFIG.discountedRate}% (karena ikut Promo XTRA)`
                        : `Tarif standar ${LIVE_XTRA_CONFIG.standardRate}%`}{' '}
                      · Maks {formatRupiah(LIVE_XTRA_CONFIG.cap)}/item
                    </div>
                  </div>
                </label>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono tabular-nums font-semibold text-slate-900">
                    {input.enableLiveXtra
                      ? formatPercent(effectiveRates.liveRate, 1)
                      : '0%'}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    -{formatRupiah(result.liveXtraFee.amount)}
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Tariff Override Toggle */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCustomRates((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-600 hover:text-slate-900 py-1"
              >
                <span>
                  Sesuaikan persentase Admin / GO XTRA secara manual (opsional)
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${
                    showCustomRates ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {showCustomRates && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={input.useCustomAdminRate}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            useCustomAdminRate: e.target.checked,
                            customAdminRate: effectiveRates.adminRate,
                          }))
                        }
                        className="h-3.5 w-3.5 rounded accent-[#EE4D2D]"
                      />
                      <span>Override Tarif Admin (%)</span>
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="30"
                      disabled={!input.useCustomAdminRate}
                      value={
                        input.useCustomAdminRate
                          ? input.customAdminRate
                          : effectiveRates.adminRate
                      }
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          customAdminRate: Math.max(
                            0,
                            parseFloat(e.target.value) || 0
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-mono tabular-nums disabled:bg-slate-50 disabled:text-slate-400 outline-none focus:border-[#EE4D2D]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={input.useCustomGoxRate}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            useCustomGoxRate: e.target.checked,
                            customGoxRate: effectiveRates.goxRate,
                          }))
                        }
                        className="h-3.5 w-3.5 rounded accent-[#EE4D2D]"
                      />
                      <span>Override Tarif GO XTRA (%)</span>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="20"
                      disabled={!input.useCustomGoxRate}
                      value={
                        input.useCustomGoxRate
                          ? input.customGoxRate
                          : effectiveRates.goxRate
                      }
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          customGoxRate: Math.max(
                            0,
                            parseFloat(e.target.value) || 0
                          ),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-mono tabular-nums disabled:bg-slate-50 disabled:text-slate-400 outline-none focus:border-[#EE4D2D]"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Card 4: Promosi, Iklan & Pajak */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <h3 className="text-sm font-semibold text-slate-900">
              4. Biaya Promosi, Iklan & Pajak (PPN / PPh 22)
            </h3>

            {/* Marketing / Promo Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="rev-voucher"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Voucher Toko Ditanggung Penjual (Rp)
                </label>
                <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                  <span className="text-xs text-slate-400 mr-1.5">Rp</span>
                  <input
                    id="rev-voucher"
                    type="text"
                    inputMode="numeric"
                    value={
                      input.sellerVoucherFixed > 0
                        ? formatNumber(input.sellerVoucherFixed)
                        : ''
                    }
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        sellerVoucherFixed: parseNumericInput(e.target.value),
                      }))
                    }
                    placeholder="0"
                    className="w-full text-sm font-mono tabular-nums text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rev-autotopup"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Isi Saldo Iklan Otomatis (Rp)
                </label>
                <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                  <span className="text-xs text-slate-400 mr-1.5">Rp</span>
                  <input
                    id="rev-autotopup"
                    type="text"
                    inputMode="numeric"
                    value={
                      input.autoTopUpPromoFixed > 0
                        ? formatNumber(input.autoTopUpPromoFixed)
                        : ''
                    }
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        autoTopUpPromoFixed: parseNumericInput(e.target.value),
                      }))
                    }
                    placeholder="0"
                    className="w-full text-sm font-mono tabular-nums text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rev-affiliate"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Komisi Shopee Affiliate (%)
                </label>
                <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                  <input
                    id="rev-affiliate"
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
                    className="w-full text-sm font-mono tabular-nums text-slate-900 outline-none"
                  />
                  <span className="text-xs text-slate-400 ml-1.5">%</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="rev-acos"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Alokasi Iklan / ACOS Tambahan (%)
                </label>
                <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                  <input
                    id="rev-acos"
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
                    className="w-full text-sm font-mono tabular-nums text-slate-900 outline-none"
                  />
                  <span className="text-xs text-slate-400 ml-1.5">%</span>
                </div>
              </div>
            </div>

            {/* Ongkos Kirim (Ditanggung Pembeli vs Penjual / Selisih Berat) */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">
                  Estimasi Subtotal Ongkos Kirim
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {result.sellerShippingCostPerUnit > 0
                    ? `-${formatRupiah(result.sellerShippingCostPerUnit * qty)}/pesanan`
                    : 'Rp0 (Ditanggung Pembeli)'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setSellerBearsShipping(false);
                    onChange((prev) => ({ ...prev, sellerShippingCostFixed: 0 }));
                  }}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                    !sellerBearsShipping && (input.sellerShippingCostFixed || 0) === 0
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ditanggung Pembeli (Rp0)
                </button>
                <button
                  type="button"
                  onClick={() => setSellerBearsShipping(true)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                    sellerBearsShipping || (input.sellerShippingCostFixed || 0) > 0
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ditanggung Penjual / Selisih
                </button>
              </div>

              {sellerBearsShipping || (input.sellerShippingCostFixed || 0) > 0 ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="rev-seller-shipping"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Ongkir / Selisih Berat Ditanggung Penjual (Rp per pesanan)
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-[#EE4D2D]">
                    <span className="text-xs text-slate-400 mr-1.5">Rp</span>
                    <input
                      id="rev-seller-shipping"
                      type="text"
                      inputMode="numeric"
                      value={
                        (input.sellerShippingCostFixed || 0) > 0
                          ? formatNumber(input.sellerShippingCostFixed)
                          : ''
                      }
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          sellerShippingCostFixed: parseNumericInput(e.target.value),
                        }))
                      }
                      placeholder="Contoh: 5.000"
                      className="w-full text-sm font-mono tabular-nums text-slate-900 outline-none"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Muncul sebagai angka minus di laporan Shopee jika berat/volume paket melebihi input listing atau penjual mengaktifkan opsi &ldquo;Saya akan menanggung ongkos kirim&rdquo;.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Normalnya ongkir dibayar pembeli atau disubsidi voucher Shopee sehingga impas (Rp0) dan tidak memotong laba penjual.
                </p>
              )}
            </div>

            {/* Tax Controls */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-medium text-slate-700">
                    Status Pajak Penjual (PPN)
                  </span>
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

                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {(['non_pkp', 'pkp_11', 'pkp_12'] as TaxMode[]).map((tm) => {
                    const active = input.taxMode === tm;
                    return (
                      <button
                        key={tm}
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({ ...prev, taxMode: tm }))
                        }
                        className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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

                <p className="text-xs text-slate-500 leading-relaxed mt-2">
                  {TAX_MODES[input.taxMode].description}
                </p>

                {showTaxGuide && (
                  <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/90 p-3.5 space-y-2 text-xs text-slate-600 leading-relaxed">
                    <div className="font-semibold text-slate-900">
                      Ketentuan PPN di Shopee (Bukan ditentukan Shopee, tapi status pajak usaha Anda):
                    </div>
                    <ul className="space-y-1.5 list-disc pl-4">
                      <li>
                        <span className="font-semibold text-slate-800">
                          PPN atas Biaya Shopee (11%):
                        </span>{' '}
                        Sudah otomatis masuk di tarif Biaya Admin &amp; Layanan untuk semua toko, tidak perlu dipilih di sini.
                      </li>
                      <li>
                        <span className="font-semibold text-slate-800">
                          Pilih Non-PKP (0%):
                        </span>{' '}
                        Jika usaha Anda belum dikukuhkan PKP (umumnya UMKM omzet di bawah Rp4,8 Miliar/tahun).
                      </li>
                      <li>
                        <span className="font-semibold text-slate-800">
                          Pilih PKP · PPN 11%:
                        </span>{' '}
                        Jika PT/CV/usaha Anda sudah PKP &amp; menjual barang umum (makanan, fashion, kosmetik, elektronik biasa). Shopee tidak memotong PPN ini di saldo cair, tetapi Anda wajib menyetorkannya sendiri ke DJP.
                      </li>
                      <li>
                        <span className="font-semibold text-slate-800">
                          Pilih PKP · PPN 12%:
                        </span>{' '}
                        Khusus PKP yang menjual barang mewah objek PPnBM (sangat jarang untuk produk Shopee biasa).
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              {input.taxMode !== 'non_pkp' && (
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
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
                    <span className="font-medium text-slate-800">
                      Kreditkan PPN Masukan dari HPP
                    </span>{' '}
                    (Faktur Pajak pembelian barang dagangan mengurangi PPN kurang bayar)
                  </div>
                </label>
              )}

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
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
                  <span className="font-medium text-slate-800">
                    Potong PPh Pasal 22 Marketplace {PPH22_MARKETPLACE_CONFIG.rate}% (PMK 37/2025)
                  </span>{' '}
                  — Dipotong langsung oleh Shopee (
                  {input.taxMode !== 'non_pkp'
                    ? '0,5% × DPP'
                    : '0,5% × Harga Jual'}
                  )
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Reverse Result & Seller Centre Style Receipt */}
        <div className="xl:col-span-5 space-y-5 xl:sticky xl:top-22">
          {/* Card A: Primary Profit & Payout Summary */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            {/* Explicit Health Status Banner */}
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${profitHealth.surfaceClass} ${profitHealth.textClass}`}
            >
              <HealthIcon className="h-4 w-4 shrink-0" />
              <span>{profitHealth.label}</span>
            </div>

            {/* Hero Metric: Net Profit */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Laba Bersih{' '}
                  {receiptScope === 'order' && qty > 1
                    ? `(${qty} pcs / pesanan)`
                    : 'per Pcs'}
                </p>
                <div
                  className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight mt-1 ${
                    result.netProfit < 0
                      ? 'text-red-600'
                      : result.netMarginPercent < 10
                      ? 'text-amber-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {formatRupiah(result.netProfit * multiplier)}
                </div>
              </div>

              {qty > 1 && (
                <div className="inline-flex p-0.5 bg-slate-100 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setReceiptScope('unit')}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                      receiptScope === 'unit'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    1 Pcs
                  </button>
                  <button
                    type="button"
                    onClick={() => setReceiptScope('order')}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                      receiptScope === 'order'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {qty} Pcs
                  </button>
                </div>
              )}
            </div>

            {/* 3 Key Ratios Strip */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100">
              <div>
                <div className="text-[11px] text-slate-500">Margin Bersih</div>
                <div
                  className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                    result.netMarginPercent < 0
                      ? 'text-red-600'
                      : 'text-slate-900'
                  }`}
                >
                  {formatPercent(result.netMarginPercent, 2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Markup HPP</div>
                <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatPercent(result.markupOnHppPercent, 1)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">BEP ROAS Iklan</div>
                <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {result.breakEvenRoas !== null
                    ? `${result.breakEvenRoas.toFixed(2)}×`
                    : '—'}
                </div>
              </div>
            </div>

            {/* Payout vs Deductions Highlight Row */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
              <div className="bg-orange-50/60 border border-orange-200/80 rounded-lg px-3 py-2.5">
                <div className="text-[11px] text-slate-600">
                  Dana Cair Shopee
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-[#EE4D2D] mt-0.5">
                  {formatRupiah(result.shopeePayout * multiplier)}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
                <div className="text-[11px] text-slate-600">
                  Total Potongan Shopee
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  -{formatRupiah(totalShopeeWithPph22 * multiplier)}
                  <span className="text-[11px] font-normal text-slate-500 ml-1">
                    ({formatPercent(totalShopeeWithPph22Pct, 1)})
                  </span>
                </div>
              </div>
            </div>

            {/* Stacked Composition Bar */}
            {result.sellingPrice > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  <div
                    style={{ width: `${composition.modalPct}%` }}
                    className="bg-slate-700 h-full"
                    title="Modal (HPP + Packing)"
                  />
                  <div
                    style={{ width: `${composition.shopeePct}%` }}
                    className="bg-[#EE4D2D] h-full"
                    title="Potongan Shopee & Iklan"
                  />
                  <div
                    style={{ width: `${composition.taxPct}%` }}
                    className="bg-amber-500 h-full"
                    title="Pajak (PPN & PPh 22)"
                  />
                  <div
                    style={{ width: `${composition.profitPct}%` }}
                    className="bg-emerald-500 h-full"
                    title="Laba Bersih"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-slate-700 inline-block" />
                    Modal {formatPercent(composition.modalPct, 1)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-[#EE4D2D] inline-block" />
                    Shopee {formatPercent(composition.shopeePct, 1)}
                  </span>
                  {composition.taxPct > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-xs bg-amber-500 inline-block" />
                      Pajak {formatPercent(composition.taxPct, 1)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-emerald-500 inline-block" />
                    Laba {formatPercent(composition.profitPct, 1)}
                  </span>
                </div>
              </div>
            )}

            {/* Actionable Recovery Box when Loss or Thin Margin */}
            {recommended15Result && recommended15Result.feasible && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">
                    Titik Impas (BEP, Laba Rp0):
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatRupiah(result.breakEvenPrice)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600">
                    Rekomendasi harga (Margin 15%):
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-semibold text-[#D73A1B]">
                      {formatRupiah(recommended15Result.sellingPrice)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          manualSellingPrice: recommended15Result.sellingPrice,
                        }))
                      }
                      className="text-[11px] font-semibold text-[#EE4D2D] hover:text-[#D73A1B] underline underline-offset-2 whitespace-nowrap"
                    >
                      Coba harga ini
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Card B: Rincian Penghasilan ala Shopee Seller Centre */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Rincian Penghasilan (Standar Seller Centre)
              </h3>
              <span className="text-xs text-slate-500">
                {receiptScope === 'order' && qty > 1 ? `× ${qty} pcs` : 'Per 1 pcs'}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              {/* Subtotal Pesanan */}
              <div className="flex items-center justify-between font-semibold text-slate-900 pb-2 border-b border-slate-100">
                <span>Subtotal Pesanan</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(result.sellingPrice * multiplier)}
                </span>
              </div>

              {/* Estimasi Subtotal Ongkos Kirim (Persis posisi Seller Centre Shopee) */}
              <div className="flex items-center justify-between font-semibold text-slate-800">
                <div>
                  <span>Estimasi Subtotal Ongkos Kirim</span>
                  {result.sellerShippingCostPerUnit > 0 && (
                    <span className="block font-normal text-[11px] text-slate-500">
                      Selisih berat / ongkir ditanggung penjual
                    </span>
                  )}
                </div>
                <span
                  className={`font-mono tabular-nums shrink-0 ${
                    result.sellerShippingCostPerUnit > 0
                      ? 'text-slate-900'
                      : 'text-slate-500 font-normal'
                  }`}
                >
                  {result.sellerShippingCostPerUnit > 0
                    ? `-${formatRupiah(result.sellerShippingCostPerUnit * multiplier)}`
                    : 'Rp0'}
                </span>
              </div>

              {/* Group 1: Biaya Platform */}
              <div className="space-y-1">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>Biaya Platform</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    -{formatRupiah(result.totalPlatformFees * multiplier)}
                  </span>
                </div>
                <div className="pl-3 space-y-1 text-slate-500">
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      Biaya Administrasi ({formatPercent(result.adminFee.effectiveRate, 2)}, incl. PPN 11%)
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      -{formatRupiah(result.adminFee.amount * multiplier)}
                    </span>
                  </div>
                  {input.includeOrderProcessingFee && (
                    <div className="flex items-center justify-between gap-2">
                      <span>Biaya Proses Pesanan</span>
                      <span className="font-mono tabular-nums shrink-0">
                        -{formatRupiah(result.orderProcessingFeePerUnit * multiplier)}
                      </span>
                    </div>
                  )}
                  {input.shopType === 'mall' && (
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        Biaya Pembayaran Mall ({formatPercent(result.paymentFee.effectiveRate, 2)}
                        {result.paymentFee.capHit ? ', Cap' : ''})
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        -{formatRupiah(result.paymentFee.amount * multiplier)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Group 2: Biaya Gratis Ongkir XTRA */}
              {input.enableGox && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between font-semibold text-slate-800">
                    <span>Biaya Gratis Ongkir XTRA</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatRupiah(result.goxFee.amount * multiplier)}
                    </span>
                  </div>
                  <div className="pl-3 flex items-center justify-between gap-2 text-slate-500">
                    <span>
                      Ukuran {input.productSize === 'standard' ? 'Biasa' : 'Khusus'} (Kat. {effectiveGroup} · {formatPercent(result.goxFee.effectiveRate, 2)}
                      {result.goxFee.capHit ? ', Cap' : ''})
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      -{formatRupiah(result.goxFee.amount * multiplier)}
                    </span>
                  </div>
                </div>
              )}

              {/* Group 3: Biaya Layanan (Promo XTRA & Live XTRA) */}
              {totalServiceFees > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between font-semibold text-slate-800">
                    <span>Biaya Layanan</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatRupiah(totalServiceFees * multiplier)}
                    </span>
                  </div>
                  <div className="pl-3 space-y-1 text-slate-500">
                    {result.promoXtraFee.amount > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {PROMO_XTRA_CONFIG[input.promoXtra].label} (
                          {formatPercent(result.promoXtraFee.effectiveRate, 2)}
                          {result.promoXtraFee.capHit ? ', Cap' : ''})
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          -{formatRupiah(result.promoXtraFee.amount * multiplier)}
                        </span>
                      </div>
                    )}
                    {result.liveXtraFee.amount > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          Biaya Layanan Shopee Live XTRA (
                          {formatPercent(result.liveXtraFee.effectiveRate, 2)}
                          {result.liveXtraFee.capHit ? ', Cap' : ''})
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          -{formatRupiah(result.liveXtraFee.amount * multiplier)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Group 4: Biaya Promosi */}
              {totalPromoDeductions > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between font-semibold text-slate-800">
                    <span>Biaya Promosi</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatRupiah(totalPromoDeductions * multiplier)}
                    </span>
                  </div>
                  <div className="pl-3 space-y-1 text-slate-500">
                    {result.sellerVoucherFixed > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span>Voucher Toko Ditanggung Penjual</span>
                        <span className="font-mono tabular-nums shrink-0">
                          -{formatRupiah(result.sellerVoucherFixed * multiplier)}
                        </span>
                      </div>
                    )}
                    {result.affiliateFee.amount > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          Komisi Affiliate ({formatPercent(result.affiliateFee.effectiveRate, 1)})
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          -{formatRupiah(result.affiliateFee.amount * multiplier)}
                        </span>
                      </div>
                    )}
                    {result.autoTopUpPromoFixed > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span>Biaya Isi Saldo Otomatis (dari penghasilan)</span>
                        <span className="font-mono tabular-nums shrink-0">
                          -{formatRupiah(result.autoTopUpPromoFixed * multiplier)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Group 5: Pajak PPh 22 */}
              {input.includePph22 && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between font-semibold text-slate-800">
                    <span>Pajak</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatRupiah(result.pph22 * multiplier)}
                    </span>
                  </div>
                  <div className="pl-3 flex items-center justify-between gap-2 text-slate-500">
                    <span>
                      PPh 22 ({PPH22_MARKETPLACE_CONFIG.rate}% ×{' '}
                      {input.taxMode !== 'non_pkp'
                        ? `DPP ${formatRupiah(result.dpp * multiplier)}`
                        : 'Harga Jual'}
                      )
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      -{formatRupiah(result.pph22 * multiplier)}
                    </span>
                  </div>
                </div>
              )}

              {/* Estimasi Total Penghasilan (Dana Cair) */}
              <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-200 text-sm font-bold">
                <span className="text-slate-900">Estimasi Total Penghasilan</span>
                <span className="font-mono tabular-nums text-[#EE4D2D]">
                  {formatRupiah(result.shopeePayout * multiplier)}
                </span>
              </div>

              {/* Post-Payout Seller Costs */}
              <div className="pt-3 mt-2 border-t border-dashed border-slate-200 space-y-1.5 text-slate-600">
                <div className="flex items-center justify-between">
                  <span>HPP + Packing + Operasional</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    -{formatRupiah(result.totalModal * multiplier)}
                  </span>
                </div>
                {result.adsFee.amount > 0 && (
                  <div className="flex items-center justify-between">
                    <span>
                      Alokasi Iklan ACOS ({formatPercent(result.adsFee.effectiveRate, 1)})
                    </span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatRupiah(result.adsFee.amount * multiplier)}
                    </span>
                  </div>
                )}
                {result.ppnRate > 0 && (
                  <div className="flex items-center justify-between">
                    <span>
                      PPN {result.ppnRate}% Netto Disetor
                      {input.hppIncludesPpnInput ? ' (setelah kredit HPP)' : ''}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900">
                      -{formatRupiah(result.ppnNetPayable * multiplier)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-sm font-bold">
                  <span className="text-slate-900">Laba Bersih Akhir</span>
                  <span
                    className={`font-mono tabular-nums ${
                      result.netProfit < 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {formatRupiah(result.netProfit * multiplier)}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Action Buttons */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={onSaveSku}
                className="flex-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#EE4D2D] hover:bg-[#D73A1B] rounded-lg transition-colors whitespace-nowrap"
              >
                Simpan Simulasi ke Daftar SKU
              </button>
              <button
                type="button"
                onClick={() => onOpenForwardWithTarget(15)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Cari Harga Ideal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>

          {/* Card C: Proyeksi Laba Bulanan */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">
              Proyeksi Laba Bersih Berdasarkan Volume Penjualan
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[30, 100, 300].map((vol) => (
                <div
                  key={vol}
                  className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-2.5"
                >
                  <div className="text-[11px] text-slate-500">
                    {vol} pcs / bln
                  </div>
                  <div
                    className={`text-xs sm:text-sm font-bold font-mono tabular-nums mt-1 truncate ${
                      result.netProfit < 0
                        ? 'text-red-600'
                        : 'text-slate-900'
                    }`}
                  >
                    {formatRupiah(result.netProfit * vol)}
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-slate-400 mt-0.5 truncate">
                    Omzet {formatRupiah(result.sellingPrice * vol)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Full-Width Section: Dampak Program Seller terhadap Laba */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Simulasi Dampak Program Seller pada Harga {formatRupiah(result.sellingPrice)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Bandingkan sisa laba bersih Anda jika mengaktifkan atau menonaktifkan program XTRA tanpa mengubah harga jual.
            </p>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            HPP {formatRupiah(input.hpp)} ·{' '}
            {SHOP_TYPES.find((s) => s.id === input.shopType)?.shortLabel}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Kombinasi Program</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Potongan Shopee + PPh 22
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Dana Cair Shopee
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Laba Bersih / Pcs
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Margin
                </th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {programScenarios.map((row) => {
                const totalPot =
                  row.result.totalShopeeDeductions + row.result.pph22;
                const potPct =
                  row.result.sellingPrice > 0
                    ? (totalPot / row.result.sellingPrice) * 100
                    : 0;
                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      row.isCurrent
                        ? 'bg-orange-50/50'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3 px-5">
                      <div className="font-semibold text-slate-900">
                        {row.label}
                        {row.isCurrent && (
                          <span className="ml-2 text-[11px] font-semibold text-[#D73A1B]">
                            · Aktif
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {row.summary}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      -{formatRupiah(totalPot)}
                      <span className="text-slate-400 ml-1">
                        ({formatPercent(potPct, 1)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {formatRupiah(row.result.shopeePayout)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        row.result.netProfit < 0
                          ? 'text-red-600'
                          : row.result.netMarginPercent < 10
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatRupiah(row.result.netProfit)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                        row.result.netMarginPercent < 0
                          ? 'text-red-600'
                          : 'text-slate-800'
                      }`}
                    >
                      {formatPercent(row.result.netMarginPercent, 2)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {row.isCurrent ? (
                        <span className="text-xs font-medium text-slate-400">
                          Sedang dipakai
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              enableGox: row.enableGox,
                              promoXtra: row.promoXtra,
                              enableLiveXtra: row.enableLiveXtra,
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#D73A1B] border border-slate-200 hover:border-[#EE4D2D]/50 rounded-md transition-colors"
                        >
                          Terapkan
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
