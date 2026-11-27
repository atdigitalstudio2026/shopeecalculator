import {
  CalcMode,
  DEFAULT_ORDER_PROCESSING_FEE,
  getCategoryById,
  GOX_CAPS,
  LIVE_XTRA_CONFIG,
  MALL_PAYMENT_FEE_CONFIG,
  MarginMode,
  PPH22_MARKETPLACE_CONFIG,
  ProductSizeType,
  PROMO_XTRA_CONFIG,
  PromoXtraType,
  RoundingMode,
  ShopType,
  TAX_MODES,
  TaxMode,
} from '../data/shopeeFees';

export interface CalculatorInput {
  productName: string;
  autoDetectCategory: boolean;
  shopType: ShopType;
  categoryId: string;
  productSize: ProductSizeType;

  // Cost components (Rp)
  hpp: number;
  packingCost: number;
  otherFixedCost: number;

  // Shopee fees & programs
  includeOrderProcessingFee: boolean;
  orderProcessingFee: number;
  avgQtyPerOrder: number;
  enableGox: boolean;
  promoXtra: PromoXtraType;
  enableLiveXtra: boolean;

  // Optional custom rate overrides
  useCustomAdminRate: boolean;
  customAdminRate: number;
  useCustomGoxRate: boolean;
  customGoxRate: number;

  // Marketing / Promo costs
  adsAcosPercent: number; // Budget iklan Shopee % dari omzet (terpisah dari saldo penghasilan)
  affiliatePercent: number; // Komisi Shopee Affiliate %
  sellerVoucherFixed: number; // Voucher toko nominal Rp per pcs
  autoTopUpPromoFixed: number; // Biaya Isi Saldo Otomatis (dari penghasilan), Rp per pcs
  sellerShippingCostFixed: number; // Estimasi Ongkir / Selisih Berat ditanggung penjual (Rp per pesanan)

  // Tax settings
  taxMode: TaxMode;
  hppIncludesPpnInput: boolean; // Kredit PPN Masukan dari pembelian HPP (PKP)
  includePph22: boolean; // PPh Pasal 22 Marketplace 0,5% (PMK 37/2025 — dipotong langsung Shopee)

  // Pricing mode & targets
  calcMode: CalcMode;
  marginMode: MarginMode;
  targetMarginPercent: number; // % dari Harga Jual
  targetMarkupPercent: number; // % dari HPP
  targetProfitFixed: number; // Rp nominal
  manualSellingPrice: number; // Untuk mode 'check_margin'
  roundingMode: RoundingMode;
}

export interface FeeLineResult {
  amount: number;
  effectiveRate: number; // actual % of selling price
  nominalRate: number; // configured %
  capHit: boolean;
  capAmount: number;
}

export interface CalculationResult {
  feasible: boolean;
  infeasibleReason?: string;

  sellingPriceRaw: number; // Exact unrounded price
  sellingPrice: number; // Final price (rounded if find_price mode)

  // Cost base
  hpp: number;
  packingCost: number;
  otherFixedCost: number;
  totalModal: number; // HPP + Packing + Other

  // Shopee deductions
  adminFee: FeeLineResult;
  paymentFee: FeeLineResult; // Biaya Pembayaran 1,80% khusus Shopee Mall (maks Rp50rb/qty)
  orderProcessingFeePerUnit: number;
  totalPlatformFees: number; // Biaya Platform = Admin + Proses Pesanan + Pembayaran
  goxFee: FeeLineResult;
  promoXtraFee: FeeLineResult;
  liveXtraFee: FeeLineResult;
  affiliateFee: FeeLineResult;
  sellerVoucherFixed: number;
  autoTopUpPromoFixed: number; // Biaya Promosi (Isi Saldo Otomatis dari penghasilan)
  sellerShippingCostPerUnit: number; // Estimasi Subtotal Ongkos Kirim ditanggung penjual per pcs
  totalShopeeDeductions: number; // Total potongan layanan, ongkir penjual & platform Shopee (sebelum pajak)
  shopeePayout: number; // Estimasi Total Penghasilan (Dana Cair Saldo Penjual setelah potongan & PPh 22)

  // Marketing (external/ad wallet)
  adsFee: FeeLineResult;

  // Tax breakdown
  taxMode: TaxMode;
  ppnRate: number;
  dpp: number; // Dasar Pengenaan Pajak (Harga sebelum PPN)
  ppnOutput: number; // PPN Keluaran dari harga jual
  ppnInputCredit: number; // PPN Masukan dari HPP (jika dikreditkan)
  ppnNetPayable: number; // PPN kurang bayar yang disetor ke negara
  pph22: number; // PPh Pasal 22 0,5% (PKP: 0,5% × DPP; Non-PKP: 0,5% × Bruto) dipotong Shopee
  totalTaxBurden: number; // ppnNetPayable + pph22

  // Profitability
  netProfit: number;
  netMarginPercent: number; // netProfit / sellingPrice * 100
  markupOnHppPercent: number; // netProfit / hpp * 100
  roiTotalModalPercent: number; // netProfit / totalModal * 100

  // Safety & Ads Metrics
  breakEvenPrice: number;
  profitBeforeAds: number;
  breakEvenRoas: number | null; // P / profitBeforeAds (if profitBeforeAds > 0)
  totalFeePercentOfPrice: number; // (totalShopeeDeductions + adsFee + totalTaxBurden) / P * 100
}

export interface SavedSkuItem {
  id: string;
  savedAt: string;
  input: CalculatorInput;
  summary: {
    sellingPrice: number;
    netProfit: number;
    netMarginPercent: number;
    totalShopeeDeductions: number;
    totalTaxBurden: number;
    categoryName: string;
    categoryGroup: string;
  };
}

export const DEFAULT_CALCULATOR_INPUT: CalculatorInput = {
  productName: 'Kemeja Linen Oversize Wanita',
  autoDetectCategory: true,
  shopType: 'star',
  categoryId: 'fashion_pakaian',
  productSize: 'standard',

  hpp: 68000,
  packingCost: 2500,
  otherFixedCost: 0,

  includeOrderProcessingFee: true,
  orderProcessingFee: DEFAULT_ORDER_PROCESSING_FEE,
  avgQtyPerOrder: 1,
  enableGox: true,
  promoXtra: 'xtra',
  enableLiveXtra: false,

  useCustomAdminRate: false,
  customAdminRate: 10.5,
  useCustomGoxRate: false,
  customGoxRate: 5.5,

  adsAcosPercent: 5,
  affiliatePercent: 0,
  sellerVoucherFixed: 0,
  autoTopUpPromoFixed: 0,
  sellerShippingCostFixed: 0,

  taxMode: 'pkp_11',
  hppIncludesPpnInput: true,
  includePph22: true,

  calcMode: 'find_price',
  marginMode: 'margin_price',
  targetMarginPercent: 20,
  targetMarkupPercent: 35,
  targetProfitFixed: 25000,
  manualSellingPrice: 149900,
  roundingMode: '900',
};

export function getEffectiveRates(input: CalculatorInput) {
  const category = getCategoryById(input.categoryId);

  const adminRate = input.useCustomAdminRate
    ? Math.max(0, input.customAdminRate)
    : category.adminRate[input.shopType];

  const paymentFeeRate =
    input.shopType === 'mall' ? MALL_PAYMENT_FEE_CONFIG.rate : 0;
  const paymentFeeCap = MALL_PAYMENT_FEE_CONFIG.cap;

  const goxRate = input.enableGox
    ? input.useCustomGoxRate
      ? Math.max(0, input.customGoxRate)
      : category.goxRate[input.productSize][input.shopType]
    : 0;
  const goxCap = GOX_CAPS[input.productSize];

  const promoCfg = PROMO_XTRA_CONFIG[input.promoXtra];
  const promoRate = promoCfg.rate;
  const promoCap = promoCfg.cap;

  const liveRate = input.enableLiveXtra
    ? input.promoXtra !== 'none'
      ? LIVE_XTRA_CONFIG.discountedRate
      : LIVE_XTRA_CONFIG.standardRate
    : 0;
  const liveCap = LIVE_XTRA_CONFIG.cap;

  const ppnRate = TAX_MODES[input.taxMode].ppnRate;
  const pph22Rate = input.includePph22 ? PPH22_MARKETPLACE_CONFIG.rate : 0;

  return {
    category,
    adminRate,
    paymentFeeRate,
    paymentFeeCap,
    goxRate,
    goxCap,
    promoRate,
    promoCap,
    liveRate,
    liveCap,
    ppnRate,
    pph22Rate,
  };
}

export function applyPsychologicalRounding(
  price: number,
  mode: RoundingMode
): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  if (mode === 'none') return Math.ceil(price);
  if (mode === '100') return Math.ceil(price / 100) * 100;
  if (mode === '500') return Math.ceil(price / 500) * 500;
  if (mode === '900') {
    // Round up to next ...900 (e.g., 142.100 -> 142.900; 142.950 -> 143.900)
    const thousands = Math.floor(price / 1000);
    const candidate = thousands * 1000 + 900;
    return candidate >= price ? candidate : (thousands + 1) * 1000 + 900;
  }
  return Math.ceil(price);
}

/**
 * Computes full exact breakdown for a given selling price P.
 */
export function calculateAtPrice(
  input: CalculatorInput,
  sellingPrice: number,
  rawPrice?: number,
  breakEvenOverride?: number
): CalculationResult {
  const P = Math.max(0, sellingPrice);
  const rates = getEffectiveRates(input);

  const hpp = Math.max(0, input.hpp);
  const packingCost = Math.max(0, input.packingCost);
  const otherFixedCost = Math.max(0, input.otherFixedCost);
  const totalModal = hpp + packingCost + otherFixedCost;

  const qty = Math.max(1, input.avgQtyPerOrder || 1);
  const orderProcessingFeePerUnit = input.includeOrderProcessingFee
    ? Math.max(0, input.orderProcessingFee) / qty
    : 0;

  const sellerVoucherFixed = Math.max(0, input.sellerVoucherFixed);
  const autoTopUpPromoFixed = Math.max(0, input.autoTopUpPromoFixed || 0);
  const sellerShippingCostPerUnit =
    Math.max(0, input.sellerShippingCostFixed || 0) / qty;

  // Admin fee (uncapped %, sudah termasuk PPN 11% admin)
  const adminAmount = (P * rates.adminRate) / 100;
  const adminFee: FeeLineResult = {
    amount: adminAmount,
    effectiveRate: P > 0 ? (adminAmount / P) * 100 : rates.adminRate,
    nominalRate: rates.adminRate,
    capHit: false,
    capAmount: 0,
  };

  // Biaya Pembayaran khusus Shopee Mall (1,80%, maks Rp50.000/qty)
  const paymentRaw = (P * rates.paymentFeeRate) / 100;
  const paymentCapHit =
    rates.paymentFeeRate > 0 &&
    rates.paymentFeeCap > 0 &&
    paymentRaw > rates.paymentFeeCap;
  const paymentAmount = paymentCapHit ? rates.paymentFeeCap : paymentRaw;
  const paymentFee: FeeLineResult = {
    amount: paymentAmount,
    effectiveRate: P > 0 ? (paymentAmount / P) * 100 : rates.paymentFeeRate,
    nominalRate: rates.paymentFeeRate,
    capHit: paymentCapHit,
    capAmount: rates.paymentFeeCap,
  };

  const totalPlatformFees =
    adminAmount + orderProcessingFeePerUnit + paymentAmount;

  // Gratis Ongkir XTRA (capped)
  const goxRaw = (P * rates.goxRate) / 100;
  const goxCapHit = rates.goxRate > 0 && rates.goxCap > 0 && goxRaw > rates.goxCap;
  const goxAmount = goxCapHit ? rates.goxCap : goxRaw;
  const goxFee: FeeLineResult = {
    amount: goxAmount,
    effectiveRate: P > 0 ? (goxAmount / P) * 100 : rates.goxRate,
    nominalRate: rates.goxRate,
    capHit: goxCapHit,
    capAmount: rates.goxCap,
  };

  // Promo XTRA / XTRA+ (capped)
  const promoRaw = (P * rates.promoRate) / 100;
  const promoCapHit =
    rates.promoRate > 0 && rates.promoCap > 0 && promoRaw > rates.promoCap;
  const promoAmount = promoCapHit ? rates.promoCap : promoRaw;
  const promoXtraFee: FeeLineResult = {
    amount: promoAmount,
    effectiveRate: P > 0 ? (promoAmount / P) * 100 : rates.promoRate,
    nominalRate: rates.promoRate,
    capHit: promoCapHit,
    capAmount: rates.promoCap,
  };

  // Live XTRA (capped)
  const liveRaw = (P * rates.liveRate) / 100;
  const liveCapHit =
    rates.liveRate > 0 && rates.liveCap > 0 && liveRaw > rates.liveCap;
  const liveAmount = liveCapHit ? rates.liveCap : liveRaw;
  const liveXtraFee: FeeLineResult = {
    amount: liveAmount,
    effectiveRate: P > 0 ? (liveAmount / P) * 100 : rates.liveRate,
    nominalRate: rates.liveRate,
    capHit: liveCapHit,
    capAmount: rates.liveCap,
  };

  // Affiliate fee
  const affRate = Math.max(0, input.affiliatePercent);
  const affAmount = (P * affRate) / 100;
  const affiliateFee: FeeLineResult = {
    amount: affAmount,
    effectiveRate: affRate,
    nominalRate: affRate,
    capHit: false,
    capAmount: 0,
  };

  // Ads / ACOS (alokasi iklan tambahan di luar saldo penghasilan)
  const adsRate = Math.max(0, input.adsAcosPercent);
  const adsAmount = (P * adsRate) / 100;
  const adsFee: FeeLineResult = {
    amount: adsAmount,
    effectiveRate: adsRate,
    nominalRate: adsRate,
    capHit: false,
    capAmount: 0,
  };

  // Tax PPN & PPh 22 (PMK 37/2025) calculation
  const t = rates.ppnRate / 100;
  const dpp = t > 0 ? P / (1 + t) : P;
  const ppnOutput = t > 0 ? P - dpp : 0;
  const ppnInputCredit =
    t > 0 && input.hppIncludesPpnInput ? hpp * (t / (1 + t)) : 0;
  const ppnNetPayable = Math.max(0, ppnOutput - ppnInputCredit);

  // PPh 22 0,5% dipotong langsung oleh Shopee: berbasis DPP jika PKP, bruto jika Non-PKP
  const pph22 = (dpp * rates.pph22Rate) / 100;
  const totalTaxBurden = ppnNetPayable + pph22;

  // Total Shopee platform, shipping & service deductions (excluding tax)
  const totalShopeeDeductions =
    sellerShippingCostPerUnit +
    totalPlatformFees +
    goxAmount +
    promoAmount +
    liveAmount +
    affAmount +
    sellerVoucherFixed +
    autoTopUpPromoFixed;

  // Estimasi Total Penghasilan Shopee (dipotong langsung oleh Shopee termasuk PPh 22)
  const shopeePayout = P - totalShopeeDeductions - pph22;

  // Net Profit (PPN disetor penjual PKP ke kas negara, PPh 22 sudah dipotong di shopeePayout)
  const netProfit =
    P - totalModal - totalShopeeDeductions - adsAmount - totalTaxBurden;
  const netMarginPercent = P > 0 ? (netProfit / P) * 100 : 0;
  const markupOnHppPercent = hpp > 0 ? (netProfit / hpp) * 100 : 0;
  const roiTotalModalPercent = totalModal > 0 ? (netProfit / totalModal) * 100 : 0;

  // Break-even ROAS (profit available before ad spend)
  const profitBeforeAds = netProfit + adsAmount;
  const breakEvenRoas =
    profitBeforeAds > 0 && P > 0 ? P / profitBeforeAds : null;

  const totalFeePercentOfPrice =
    P > 0 ? ((totalShopeeDeductions + adsAmount + totalTaxBurden) / P) * 100 : 0;

  return {
    feasible: true,
    sellingPriceRaw: rawPrice ?? P,
    sellingPrice: P,
    hpp,
    packingCost,
    otherFixedCost,
    totalModal,
    adminFee,
    paymentFee,
    orderProcessingFeePerUnit,
    totalPlatformFees,
    goxFee,
    promoXtraFee,
    liveXtraFee,
    affiliateFee,
    sellerVoucherFixed,
    autoTopUpPromoFixed,
    sellerShippingCostPerUnit,
    totalShopeeDeductions,
    shopeePayout,
    adsFee,
    taxMode: input.taxMode,
    ppnRate: rates.ppnRate,
    dpp,
    ppnOutput,
    ppnInputCredit,
    ppnNetPayable,
    pph22,
    totalTaxBurden,
    netProfit,
    netMarginPercent,
    markupOnHppPercent,
    roiTotalModalPercent,
    breakEvenPrice: breakEvenOverride ?? 0,
    profitBeforeAds,
    breakEvenRoas,
    totalFeePercentOfPrice,
  };
}

/**
 * Helper: solves f(P) = 0 for strictly increasing piecewise-linear f(P).
 */
function solveMonotonicPrice(
  evalFn: (p: number) => number,
  maxAsymptoticDeductionRatio: number
): number | null {
  if (maxAsymptoticDeductionRatio >= 0.995) {
    return null;
  }
  if (evalFn(0) >= 0) return 0;

  let low = 0;
  let high = 100000;
  let safety = 0;
  while (evalFn(high) < 0 && safety < 45) {
    high *= 2;
    safety++;
    if (high > 1e12) return null;
  }
  if (evalFn(high) < 0) return null;

  for (let i = 0; i < 65; i++) {
    const mid = (low + high) / 2;
    if (evalFn(mid) >= 0) {
      high = mid;
    } else {
      low = mid;
    }
  }
  return high;
}

/**
 * Main entry point: solves either Find Ideal Price or Check Margin mode,
 * including exact Break-Even Price and cap-aware bisection.
 */
export function computePricing(input: CalculatorInput): CalculationResult {
  const rates = getEffectiveRates(input);
  const t = rates.ppnRate / 100;
  const ppnFraction = t > 0 ? t / (1 + t) : 0;
  const pph22EffectiveRatio = (rates.pph22Rate / 100) / (1 + t);

  // Asymptotic uncapped percentage deductions (when P -> infinity, capped fees become constant)
  const uncappedRatio =
    (rates.adminRate +
      Math.max(0, input.adsAcosPercent) +
      Math.max(0, input.affiliatePercent)) /
      100 +
    ppnFraction +
    pph22EffectiveRatio;

  // Solve break-even price (NetProfit(P) = 0)
  const beSolved = solveMonotonicPrice((p) => {
    const res = calculateAtPrice(input, p, p, 0);
    return res.netProfit;
  }, uncappedRatio);
  const breakEvenPrice = beSolved !== null ? Math.ceil(beSolved) : 0;

  if (input.calcMode === 'check_margin') {
    const p = Math.max(0, input.manualSellingPrice);
    return calculateAtPrice(input, p, p, breakEvenPrice);
  }

  // Mode: find_price
  let targetRatioExtra = 0;
  if (input.marginMode === 'margin_price') {
    targetRatioExtra = Math.max(0, input.targetMarginPercent) / 100;
  }

  const totalAsymptoticRatio = uncappedRatio + targetRatioExtra;
  if (totalAsymptoticRatio >= 0.995) {
    const fallback = calculateAtPrice(input, 0, 0, breakEvenPrice);
    return {
      ...fallback,
      feasible: false,
      infeasibleReason: `Kombinasi potongan non-cap (${(uncappedRatio * 100).toFixed(1)}%) + target margin (${(targetRatioExtra * 100).toFixed(1)}%) mencapai atau melebihi 100%. Turunkan target margin atau biaya iklan agar harga jual dapat dihitung.`,
    };
  }

  const solvedRaw = solveMonotonicPrice((p) => {
    const res = calculateAtPrice(input, p, p, breakEvenPrice);
    if (input.marginMode === 'margin_price') {
      const desired = p * (Math.max(0, input.targetMarginPercent) / 100);
      return res.netProfit - desired;
    }
    if (input.marginMode === 'markup_hpp') {
      const desired = Math.max(0, input.hpp) * (Math.max(0, input.targetMarkupPercent) / 100);
      return res.netProfit - desired;
    }
    // fixed_profit
    return res.netProfit - Math.max(0, input.targetProfitFixed);
  }, totalAsymptoticRatio);

  if (solvedRaw === null) {
    const fallback = calculateAtPrice(input, 0, 0, breakEvenPrice);
    return {
      ...fallback,
      feasible: false,
      infeasibleReason:
        'Target keuntungan terlalu tinggi dibanding struktur potongan saat ini. Coba sesuaikan target margin atau program promo.',
    };
  }

  const roundedPrice = applyPsychologicalRounding(solvedRaw, input.roundingMode);
  return calculateAtPrice(input, roundedPrice, solvedRaw, breakEvenPrice);
}

export interface ShopComparisonRow {
  shopType: ShopType;
  adminRate: number;
  paymentFeeRate: number;
  goxRate: number;
  idealResult: CalculationResult;
  samePriceResult: CalculationResult;
}

export function compareAcrossShopTypes(
  input: CalculatorInput,
  referencePrice: number
): ShopComparisonRow[] {
  const types: ShopType[] = ['non_star', 'star', 'mall'];
  return types.map((shopType) => {
    const cloned: CalculatorInput = {
      ...input,
      shopType,
      useCustomAdminRate: false,
      useCustomGoxRate: false,
      calcMode: 'find_price',
    };
    const rates = getEffectiveRates(cloned);
    const idealResult = computePricing(cloned);
    const samePriceResult = computePricing({
      ...cloned,
      calcMode: 'check_margin',
      manualSellingPrice: referencePrice,
    });
    return {
      shopType,
      adminRate: rates.adminRate,
      paymentFeeRate: rates.paymentFeeRate,
      goxRate: rates.goxRate,
      idealResult,
      samePriceResult,
    };
  });
}

export interface SensitivityRow {
  targetMargin: number;
  sellingPrice: number;
  netProfit: number;
  totalDeductions: number;
  breakEvenRoas: number | null;
  feasible: boolean;
}

export function generateMarginSensitivity(
  input: CalculatorInput,
  margins: number[] = [10, 15, 20, 25, 30, 35]
): SensitivityRow[] {
  return margins.map((m) => {
    const res = computePricing({
      ...input,
      calcMode: 'find_price',
      marginMode: 'margin_price',
      targetMarginPercent: m,
    });
    return {
      targetMargin: m,
      sellingPrice: res.sellingPrice,
      netProfit: res.netProfit,
      totalDeductions: res.totalShopeeDeductions + res.adsFee.amount + res.totalTaxBurden,
      breakEvenRoas: res.breakEvenRoas,
      feasible: res.feasible,
    };
  });
}

export interface ProgramScenarioRow {
  id: string;
  label: string;
  summary: string;
  enableGox: boolean;
  promoXtra: PromoXtraType;
  enableLiveXtra: boolean;
  isCurrent: boolean;
  result: CalculationResult;
}

export function compareProgramScenarios(
  input: CalculatorInput,
  sellingPrice: number
): ProgramScenarioRow[] {
  const baseScenarios: {
    id: string;
    label: string;
    summary: string;
    enableGox: boolean;
    promoXtra: PromoXtraType;
    enableLiveXtra: boolean;
  }[] = [
    {
      id: 'basic',
      label: 'Tanpa Program XTRA',
      summary: 'Hanya Admin, Proses Pesanan & Pembayaran Mall',
      enableGox: false,
      promoXtra: 'none',
      enableLiveXtra: false,
    },
    {
      id: 'gox_only',
      label: 'Gratis Ongkir XTRA',
      summary: 'Program paling umum di Shopee',
      enableGox: true,
      promoXtra: 'none',
      enableLiveXtra: false,
    },
    {
      id: 'gox_promo',
      label: 'GO XTRA + Promo XTRA',
      summary: 'Tambah potongan Promo XTRA 4,5% (maks Rp60rb/item)',
      enableGox: true,
      promoXtra: 'xtra',
      enableLiveXtra: false,
    },
    {
      id: 'gox_live',
      label: 'GO XTRA + Shopee Live XTRA',
      summary: 'Tambah layanan Live XTRA 3,0% (maks Rp40rb/item)',
      enableGox: true,
      promoXtra: 'none',
      enableLiveXtra: true,
    },
    {
      id: 'all_xtra',
      label: 'Paket Lengkap XTRA',
      summary: 'GO XTRA + Promo XTRA + Live XTRA (diskon 2,0%)',
      enableGox: true,
      promoXtra: 'xtra',
      enableLiveXtra: true,
    },
  ];

  const hasExactMatch = baseScenarios.some(
    (s) =>
      s.enableGox === input.enableGox &&
      s.promoXtra === input.promoXtra &&
      s.enableLiveXtra === input.enableLiveXtra
  );

  const scenarios = hasExactMatch
    ? baseScenarios
    : [
        ...baseScenarios,
        {
          id: 'custom_current',
          label: 'Kombinasi Aktif Anda',
          summary: [
            input.enableGox ? 'GO XTRA' : null,
            input.promoXtra === 'xtra'
              ? 'Promo XTRA'
              : input.promoXtra === 'xtra_plus'
              ? 'Promo XTRA+'
              : null,
            input.enableLiveXtra ? 'Live XTRA' : null,
          ]
            .filter(Boolean)
            .join(' + ') || 'Konfigurasi kustom',
          enableGox: input.enableGox,
          promoXtra: input.promoXtra,
          enableLiveXtra: input.enableLiveXtra,
        },
      ];

  return scenarios.map((sc) => {
    const scenarioInput: CalculatorInput = {
      ...input,
      enableGox: sc.enableGox,
      promoXtra: sc.promoXtra,
      enableLiveXtra: sc.enableLiveXtra,
      calcMode: 'check_margin',
      manualSellingPrice: sellingPrice,
    };
    const isCurrent =
      sc.enableGox === input.enableGox &&
      sc.promoXtra === input.promoXtra &&
      sc.enableLiveXtra === input.enableLiveXtra;
    return {
      ...sc,
      isCurrent,
      result: computePricing(scenarioInput),
    };
  });
}

export function formatRupiah(value: number): string {
  if (!Number.isFinite(value)) return 'Rp0';
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rp${Math.abs(rounded).toLocaleString('id-ID')}`;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('id-ID');
}

export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}
