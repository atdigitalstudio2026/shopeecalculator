import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  getCategoryById,
  SHOP_TYPES,
  ShopType,
  TAX_MODES,
} from '../data/shopeeFees';
import {
  CalculationResult,
  CalculatorInput,
  compareAcrossShopTypes,
  formatPercent,
  formatRupiah,
} from '../utils/calculator';

interface ComparisonViewProps {
  input: CalculatorInput;
  currentResult: CalculationResult;
  onApplyShopType: (shopType: ShopType) => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  input,
  currentResult,
  onApplyShopType,
}) => {
  const [viewMode, setViewMode] = useState<'ideal_price' | 'same_price'>(
    'ideal_price'
  );

  const category = useMemo(
    () => getCategoryById(input.categoryId),
    [input.categoryId]
  );

  const referencePrice =
    currentResult.feasible && currentResult.sellingPrice > 0
      ? currentResult.sellingPrice
      : Math.max(input.hpp * 2, 100000);

  const rows = useMemo(
    () => compareAcrossShopTypes(input, referencePrice),
    [input, referencePrice]
  );

  const maxBarValue = useMemo(() => {
    return Math.max(
      ...rows.map((r) =>
        viewMode === 'ideal_price'
          ? r.idealResult.sellingPrice
          : Math.max(0, r.samePriceResult.netProfit)
      ),
      1
    );
  }, [rows, viewMode]);

  return (
    <div className="space-y-6">
      {/* Header Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 flex items-center flex-wrap gap-1.5">
              <span className="font-semibold text-slate-700">
                {input.productName || 'Produk Tanpa Nama'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {category.name} (Kategori {category.group})
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                HPP {formatRupiah(input.hpp)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{TAX_MODES[input.taxMode].shortLabel}</span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-slate-900">
              Simulasi Perbandingan 3 Tipe Toko Shopee
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lihat dampak perbedaan tarif biaya admin & Gratis Ongkir XTRA
              antara Non-Star, Star/Star+, dan Shopee Mall secara langsung.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('ideal_price')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap ${
                viewMode === 'ideal_price'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Jaga Margin Sama
            </button>
            <button
              type="button"
              onClick={() => setViewMode('same_price')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap ${
                viewMode === 'same_price'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Harga Jual Sama ({formatRupiah(referencePrice)})
            </button>
          </div>
        </div>

        {/* Visual Bar Comparison */}
        <div className="mt-6 pt-5 border-t border-slate-100 space-y-3.5">
          <div className="text-xs font-semibold text-slate-700">
            {viewMode === 'ideal_price'
              ? 'Perbandingan Harga Jual Ideal (untuk mempertahankan target margin)'
              : `Perbandingan Laba Bersih pada Harga Jual ${formatRupiah(referencePrice)}`}
          </div>

          {rows.map((row) => {
            const shop = SHOP_TYPES.find((s) => s.id === row.shopType)!;
            const res =
              viewMode === 'ideal_price' ? row.idealResult : row.samePriceResult;
            const val =
              viewMode === 'ideal_price' ? res.sellingPrice : res.netProfit;
            const pctWidth = Math.max(
              2,
              Math.min(100, (Math.max(0, val) / maxBarValue) * 100)
            );
            const isCurrent = row.shopType === input.shopType;

            return (
              <div
                key={row.shopType}
                className="grid grid-cols-12 items-center gap-3 text-xs"
              >
                <div className="col-span-4 sm:col-span-3 flex items-center gap-2">
                  <span
                    className={`font-semibold ${
                      isCurrent ? 'text-[#D73A1B]' : 'text-slate-800'
                    }`}
                  >
                    {shop.shortLabel}
                  </span>
                  {isCurrent && (
                    <span className="text-[11px] font-medium text-slate-400">
                      (Aktif)
                    </span>
                  )}
                </div>
                <div className="col-span-5 sm:col-span-6">
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${pctWidth}%` }}
                      className={`h-full rounded-full transition-all duration-200 ${
                        viewMode === 'same_price' && val < 0
                          ? 'bg-red-500'
                          : isCurrent
                          ? 'bg-[#EE4D2D]'
                          : 'bg-slate-600'
                      }`}
                    />
                  </div>
                </div>
                <div className="col-span-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                  {res.feasible ? formatRupiah(val) : '—'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Side-by-Side Comparison Matrix Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">
            Matriks Rincian Potongan & Profitabilitas per Tipe Toko
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium text-slate-500">
                <th className="py-3 pl-6 pr-3">Tipe Toko</th>
                <th className="py-3 px-3 text-right">Admin %</th>
                <th className="py-3 px-3 text-right">GO XTRA %</th>
                <th className="py-3 px-3 text-right">Harga Jual</th>
                <th className="py-3 px-3 text-right">Potongan Shopee</th>
                <th className="py-3 px-3 text-right">Pajak PPN/PPh</th>
                <th className="py-3 px-3 text-right">Laba Bersih</th>
                <th className="py-3 px-3 text-right">Margin %</th>
                <th className="py-3 pl-3 pr-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rows.map((row) => {
                const shop = SHOP_TYPES.find((s) => s.id === row.shopType)!;
                const res =
                  viewMode === 'ideal_price'
                    ? row.idealResult
                    : row.samePriceResult;
                const isCurrent = row.shopType === input.shopType;

                return (
                  <tr
                    key={row.shopType}
                    className={`transition-colors hover:bg-slate-50/70 ${
                      isCurrent ? 'bg-orange-50/40' : ''
                    }`}
                  >
                    <td className="py-3.5 pl-6 pr-3">
                      <div className="font-semibold text-slate-900">
                        {shop.label}
                      </div>
                      <div className="text-xs text-slate-500">
                        {isCurrent ? 'Tipe toko aktif saat ini' : shop.adminNote}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      <div>{formatPercent(row.adminRate, 2)}</div>
                      {row.paymentFeeRate > 0 && (
                        <div className="text-[11px] text-[#D73A1B]">
                          +{formatPercent(row.paymentFeeRate, 1)} bayar
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {input.enableGox ? formatPercent(row.goxRate, 2) : '0%'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {res.feasible ? formatRupiah(res.sellingPrice) : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#D73A1B]">
                      {res.feasible
                        ? formatRupiah(res.totalShopeeDeductions)
                        : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-blue-700">
                      {res.feasible ? formatRupiah(res.totalTaxBurden) : '—'}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono tabular-nums font-semibold ${
                        res.netProfit < 0 ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {res.feasible ? formatRupiah(res.netProfit) : '—'}
                    </td>
                    <td
                      className={`py-3.5 px-3 text-right font-mono tabular-nums ${
                        res.netProfit < 0 ? 'text-red-600' : 'text-slate-700'
                      }`}
                    >
                      {res.feasible
                        ? formatPercent(res.netMarginPercent, 1)
                        : '—'}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <button
                        type="button"
                        onClick={() => onApplyShopType(row.shopType)}
                        disabled={isCurrent}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          isCurrent
                            ? 'text-slate-400 cursor-default'
                            : 'text-[#D73A1B] hover:bg-orange-50'
                        }`}
                      >
                        <span>{isCurrent ? 'Dipilih' : 'Gunakan'}</span>
                        {!isCurrent && <ArrowRight className="h-3.5 w-3.5" />}
                      </button>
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
