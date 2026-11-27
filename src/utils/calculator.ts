import {
  CalcMode,
  DEFAULT_ORDER_PROCESSING_FEE,
  getCategoryById,
  GOX_CAPS,
  LIVE_XTRA_CONFIG,
  MarginMode,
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
  adsAcosPercent: number; // Budget iklan Shopee % dari omzet
  affiliatePercent: number; // Komisi Shopee Affiliate %
  sellerVoucherFixed: number; // Voucher toko nominal Rp per pcs

  // Tax settings
  taxMode: TaxMode;
  hppIncludesPpnInput: boolean; // Kredit PPN Masukan dari pembelian HPP (PKP)
  includePphUmkm: boolean; // PPh Final UMKM 0,5% (jika Non-PKP)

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
  goxFee: FeeLineResult;
  promoXtraFee: FeeLineResult;
  liveXtraFee: FeeLineResult;
  orderProcessingFeePerUnit: number;
  affiliateFee: FeeLineResult;
  sellerVoucherFixed: number;
  totalShopeeDeductions: number; // Deducted directly from Shopee Seller Balance
  shopeePayout: number; // Dana cair ke Saldo Penjual

  // Marketing (external/ad wallet)
  adsFee: FeeLineResult;

  // Tax breakdown
  taxMode: TaxMode;
  ppnRate: number;
  dpp: number; // Dasar Pengenaan Pajak (Harga sebelum PPN)
  ppnOutput: number; // PPN Keluaran dari harga jual
  ppnInputCredit: number; // PPN Masukan dari HPP (jika dikreditkan)
  ppnNetPayable: number; // PPN kurang bayar yang disetor ke negara
  pphUmkm: number; // PPh Final 0,5% jika aktif (Non-PKP)
  totalTaxBurden: number; // ppnNetPayable + pphUmkm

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

  taxMode: 'pkp_11',
  hppIncludesPpnInput: true,
  includePphUmkm: false,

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
  const pphRate = input.taxMode === 'non_pkp' && input.includePphUmkm ? 0.5 : 0;

  return {
    category,
    adminRate,
    goxRate,
    goxCap,
    promoRate,
    promoCap,
    liveRate,
    liveCap,
    ppnRate,
    pphRate,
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

  // Admin fee (uncapped %)
  const adminAmount = (P * rates.adminRate) / 100;
  const adminFee: FeeLineResult = {
    amount: adminAmount,
    effectiveRate: P > 0 ? (adminAmount / P) * 100 : rates.adminRate,
    nominalRate: rates.adminRate,
    capHit: false,
    capAmount: 0,
  };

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

  // Ads / ACOS
  const adsRate = Math.max(0, input.adsAcosPercent);
  const adsAmount = (P * adsRate) / 100;
  const adsFee: FeeLineResult = {
    amount: adsAmount,
    effectiveRate: adsRate,
    nominalRate: adsRate,
    capHit: false,
    capAmount: 0,
  };

  // Shopee Payout (deducted from seller balance)
  const totalShopeeDeductions =
    adminAmount +
    goxAmount +
    promoAmount +
    liveAmount +
    orderProcessingFeePerUnit +
    affAmount +
    sellerVoucherFixed;

  const shopeePayout = P - totalShopeeDeductions;

  // Tax PPN & PPh calculation
  const t = rates.ppnRate / 100;
  const dpp = t > 0 ? P / (1 + t) : P;
  const ppnOutput = t > 0 ? P - dpp : 0;
  const ppnInputCredit =
    t > 0 && input.hppIncludesPpnInput ? hpp * (t / (1 + t)) : 0;
  const ppnNetPayable = Math.max(0, ppnOutput - ppnInputCredit);

  const pphUmkm = (P * rates.pphRate) / 100;
  const totalTaxBurden = ppnNetPayable + pphUmkm;

  // Net Profit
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
    goxFee,
    promoXtraFee,
    liveXtraFee,
    orderProcessingFeePerUnit,
    affiliateFee,
    sellerVoucherFixed,
    totalShopeeDeductions,
    shopeePayout,
    adsFee,
    taxMode: input.taxMode,
    ppnRate: rates.ppnRate,
    dpp,
    ppnOutput,
    ppnInputCredit,
    ppnNetPayable,
    pphUmkm,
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

  // Asymptotic uncapped percentage deductions (when P -> infinity, capped fees become constant)
  const uncappedRatio =
    (rates.adminRate +
      Math.max(0, input.adsAcosPercent) +
      Math.max(0, input.affiliatePercent) +
      rates.pphRate) /
      100 +
    ppnFraction;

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
