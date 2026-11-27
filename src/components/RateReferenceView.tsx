import React, { useMemo, useState } from 'react';
import { Search, ArrowUpRight } from 'lucide-react';
import {
  CATEGORY_GROUP_META,
  CategoryGroup,
  DEFAULT_ORDER_PROCESSING_FEE,
  GOX_CAPS,
  LIVE_XTRA_CONFIG,
  PRODUCT_CATEGORIES,
  PROMO_XTRA_CONFIG,
} from '../data/shopeeFees';
import { formatPercent, formatRupiah } from '../utils/calculator';

interface RateReferenceViewProps {
  onSelectCategory: (categoryId: string) => void;
}

export const RateReferenceView: React.FC<RateReferenceViewProps> = ({
  onSelectCategory,
}) => {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<CategoryGroup | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRODUCT_CATEGORIES.filter((cat) => {
      if (groupFilter !== 'ALL' && cat.group !== groupFilter) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.examples.toLowerCase().includes(q) ||
        `kategori ${cat.group.toLowerCase()}`.includes(q)
      );
    });
  }, [search, groupFilter]);

  return (
    <div className="space-y-6">
      {/* Program & Tax Quick Reference */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-slate-900">
          Ringkasan Program Layanan & Ketentuan PPN Shopee Indonesia
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Acuan perhitungan otomatis yang digunakan oleh mesin kalkulator LabaShopee.
        </p>

        <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Biaya Platform & Gratis Ongkir XTRA
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                Biaya Proses Pesanan:{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatRupiah(DEFAULT_ORDER_PROCESSING_FEE)}
                </span>{' '}
                flat per transaksi selesai.
              </li>
              <li>
                Biaya Pembayaran (khusus Shopee Mall):{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  1,80%
                </span>{' '}
                (maks Rp50.000/qty). Non-Star & Star+: 0%.
              </li>
              <li>
                GO XTRA: Ukuran Biasa maks{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatRupiah(GOX_CAPS.standard)}
                </span>
                , Ukuran Khusus maks{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatRupiah(GOX_CAPS.special)}
                </span>
                /qty.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Promo XTRA & Shopee Live XTRA
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                Promo XTRA:{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatPercent(PROMO_XTRA_CONFIG.xtra.rate, 1)}
                </span>{' '}
                (maks {formatRupiah(PROMO_XTRA_CONFIG.xtra.cap)}/item).
              </li>
              <li>
                Promo XTRA+:{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatPercent(PROMO_XTRA_CONFIG.xtra_plus.rate, 1)}
                </span>{' '}
                (maks {formatRupiah(PROMO_XTRA_CONFIG.xtra_plus.cap)}/item).
              </li>
              <li>
                Live XTRA:{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatPercent(LIVE_XTRA_CONFIG.standardRate, 0)}
                </span>{' '}
                (atau{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatPercent(LIVE_XTRA_CONFIG.discountedRate, 0)}
                </span>{' '}
                jika ikut Promo XTRA, maks {formatRupiah(LIVE_XTRA_CONFIG.cap)}).
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Pajak PPN & PPh Pasal 22 (PMK 37/2025)
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                Biaya administrasi & layanan Shopee sudah termasuk PPN 11% jasa
                platform.
              </li>
              <li>
                PPh Pasal 22 (0,5%) dipotong langsung oleh Shopee: bagi PKP
                dihitung 0,5% × DPP (Harga ÷ 1,11); bagi Non-PKP 0,5% × Bruto
                (omzet &gt; Rp500 jt/thn).
              </li>
              <li>
                Penjual PKP barang umum: PPN efektif 11% (DPP Nilai Lain 11/12 ×
                12%), inklusif di harga tayang.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Category Matrix Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Tabel Tarif Biaya Admin & Gratis Ongkir XTRA per Kategori (A–E)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik baris jenis barang mana pun untuk langsung menghitung harga jualnya
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari jenis barang..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 outline-none focus:border-[#EE4D2D] w-full sm:w-52"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['ALL', 'A', 'B', 'C', 'D', 'E'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    groupFilter === g
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g === 'ALL' ? 'Semua' : `Kat. ${g}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-medium text-slate-500">
                <th className="py-3 pl-6 pr-3">Jenis Barang & Contoh Produk</th>
                <th className="py-3 px-3">Grup</th>
                <th className="py-3 px-3 text-right">Non-Star</th>
                <th className="py-3 px-3 text-right">Star / Star+</th>
                <th className="py-3 px-3 text-right">Shopee Mall</th>
                <th className="py-3 px-3 text-right">GO XTRA (Star)</th>
                <th className="py-3 pl-3 pr-6 text-right">Hitung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((cat) => (
                <tr
                  key={cat.id}
                  onClick={() => onSelectCategory(cat.id)}
                  className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                >
                  <td className="py-3 pl-6 pr-3 max-w-sm">
                    <div className="font-semibold text-slate-900">{cat.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {cat.examples}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-xs font-semibold text-[#D73A1B] whitespace-nowrap">
                      Kategori {cat.group}
                    </div>
                    <div className="text-[11px] text-slate-500 whitespace-nowrap mt-0.5">
                      {cat.mallTierLabel}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatPercent(cat.adminRate.non_star, 2)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                    {formatPercent(cat.adminRate.star, 2)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatPercent(cat.adminRate.mall, 2)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                    {formatPercent(cat.goxRate.standard.star, 1)} /{' '}
                    {formatPercent(cat.goxRate.special.star, 1)}
                  </td>
                  <td className="py-3 pl-3 pr-6 text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D73A1B] whitespace-nowrap">
                      Pakai
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Category Group Explanations Footer */}
        <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          {(['A', 'B', 'C', 'D', 'E'] as CategoryGroup[]).map((grp) => (
            <div key={grp}>
              <div className="font-semibold text-slate-800">
                {CATEGORY_GROUP_META[grp].label}
              </div>
              <p className="text-slate-500 mt-0.5 leading-relaxed">
                {CATEGORY_GROUP_META[grp].summary}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
