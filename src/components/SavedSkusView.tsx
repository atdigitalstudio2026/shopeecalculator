import React, { useMemo, useState } from 'react';
import {
  Download,
  Search,
  Trash2,
  ArrowUpRight,
  BookmarkPlus,
} from 'lucide-react';
import { SHOP_TYPES, ShopType, TAX_MODES } from '../data/shopeeFees';
import {
  formatPercent,
  formatRupiah,
  SavedSkuItem,
} from '../utils/calculator';

interface SavedSkusViewProps {
  items: SavedSkuItem[];
  onLoadItem: (item: SavedSkuItem) => void;
  onDeleteItem: (id: string) => void;
  onGoToCalculator: () => void;
}

export const SavedSkusView: React.FC<SavedSkusViewProps> = ({
  items,
  onLoadItem,
  onDeleteItem,
  onGoToCalculator,
}) => {
  const [search, setSearch] = useState('');
  const [shopFilter, setShopFilter] = useState<ShopType | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (shopFilter !== 'ALL' && item.input.shopType !== shopFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.input.productName.toLowerCase().includes(q) ||
        item.summary.categoryName.toLowerCase().includes(q) ||
        `kategori ${item.summary.categoryGroup.toLowerCase()}`.includes(q)
      );
    });
  }, [items, search, shopFilter]);

  const stats = useMemo(() => {
    if (items.length === 0) {
      return { avgMargin: 0, avgProfit: 0, totalSkus: 0 };
    }
    const sumMargin = items.reduce(
      (acc, i) => acc + i.summary.netMarginPercent,
      0
    );
    const sumProfit = items.reduce((acc, i) => acc + i.summary.netProfit, 0);
    return {
      avgMargin: sumMargin / items.length,
      avgProfit: sumProfit / items.length,
      totalSkus: items.length,
    };
  }, [items]);

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const headers = [
      'Nama Produk',
      'Tipe Toko',
      'Kategori',
      'Grup',
      'HPP (Rp)',
      'Packing (Rp)',
      'Status Pajak',
      'Harga Jual Ideal (Rp)',
      'Potongan Shopee (Rp)',
      'Pajak PPN/PPh (Rp)',
      'Laba Bersih (Rp)',
      'Margin Bersih (%)',
    ];
    const rows = filtered.map((it) => {
      const shopLabel =
        SHOP_TYPES.find((s) => s.id === it.input.shopType)?.shortLabel ??
        it.input.shopType;
      return [
        `"${(it.input.productName || 'Tanpa Nama').replace(/"/g, '""')}"`,
        `"${shopLabel}"`,
        `"${it.summary.categoryName.replace(/"/g, '""')}"`,
        it.summary.categoryGroup,
        Math.round(it.input.hpp),
        Math.round(it.input.packingCost),
        `"${TAX_MODES[it.input.taxMode].shortLabel}"`,
        Math.round(it.summary.sellingPrice),
        Math.round(it.summary.totalShopeeDeductions),
        Math.round(it.summary.totalTaxBurden),
        Math.round(it.summary.netProfit),
        it.summary.netMarginPercent.toFixed(2),
      ].join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `simulasi-harga-shopee-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (items.length === 0) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <BookmarkPlus className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900">
          Belum ada simulasi SKU tersimpan
        </h2>
        <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
          Simpan hasil perhitungan harga jual produk Anda dari Kalkulator untuk
          membandingkan margin antar SKU atau mengekspornya ke CSV / Excel.
        </p>
        <button
          type="button"
          onClick={onGoToCalculator}
          className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-[#EE4D2D] hover:bg-[#D73A1B] rounded-lg transition-colors whitespace-nowrap"
        >
          Buka Kalkulator Harga
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Portfolio Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        <div>
          <p className="text-xs text-slate-500">Total SKU Tersimpan</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.totalSkus}
          </p>
        </div>
        <div className="pt-4 sm:pt-0 sm:pl-5">
          <p className="text-xs text-slate-500">Rata-rata Laba Bersih / Pcs</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatRupiah(stats.avgProfit)}
          </p>
        </div>
        <div className="pt-4 sm:pt-0 sm:pl-5">
          <p className="text-xs text-slate-500">Rata-rata Margin Bersih</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatPercent(stats.avgMargin, 1)}
          </p>
        </div>
      </section>

      {/* Catalog Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-xs">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama produk atau kategori..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 outline-none focus:border-[#EE4D2D]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['ALL', 'non_star', 'star', 'mall'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setShopFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    shopFilter === st
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL'
                    ? 'Semua'
                    : SHOP_TYPES.find((s) => s.id === st)?.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap self-start md:self-auto disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-medium text-slate-500">
                <th className="py-3 pl-6 pr-3">Produk & Kategori</th>
                <th className="py-3 px-3 text-right">HPP</th>
                <th className="py-3 px-3 text-right">Harga Jual</th>
                <th className="py-3 px-3 text-right">Potongan Shopee</th>
                <th className="py-3 px-3 text-right">Pajak</th>
                <th className="py-3 px-3 text-right">Laba Bersih</th>
                <th className="py-3 px-3 text-right">Margin</th>
                <th className="py-3 pl-3 pr-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 text-center text-xs text-slate-500"
                  >
                    Tidak ada SKU yang cocok dengan pencarian atau filter Anda.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const shopLabel =
                    SHOP_TYPES.find((s) => s.id === item.input.shopType)
                      ?.shortLabel ?? item.input.shopType;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 pl-6 pr-3 max-w-[260px]">
                        <div className="font-semibold text-slate-900 truncate">
                          {item.input.productName || 'Produk Tanpa Nama'}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 truncate">
                          {shopLabel} · Kat. {item.summary.categoryGroup} ·{' '}
                          {TAX_MODES[item.input.taxMode].shortLabel}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        {formatRupiah(item.input.hpp)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatRupiah(item.summary.sellingPrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#D73A1B]">
                        {formatRupiah(item.summary.totalShopeeDeductions)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-blue-700">
                        {formatRupiah(item.summary.totalTaxBurden)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                          item.summary.netProfit < 0
                            ? 'text-red-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {formatRupiah(item.summary.netProfit)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatPercent(item.summary.netMarginPercent, 1)}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onLoadItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#D73A1B] hover:bg-orange-50 rounded-md transition-colors whitespace-nowrap"
                            title="Muat ke kalkulator"
                          >
                            <span>Muat</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            aria-label={`Hapus ${item.input.productName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
