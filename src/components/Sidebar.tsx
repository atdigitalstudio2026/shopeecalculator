import React from 'react';
import {
  Calculator,
  ArrowLeftRight,
  Scale,
  BookmarkCheck,
  BookOpen,
  X,
} from 'lucide-react';

export type ActiveTab =
  | 'calculator'
  | 'reverse'
  | 'comparison'
  | 'saved'
  | 'rates';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  savedCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'calculator',
    label: 'Kalkulator Harga',
    description: 'HPP → harga jual ideal',
    icon: Calculator,
  },
  {
    id: 'reverse',
    label: 'Perhitungan Terbalik',
    description: 'Harga jual & HPP → cek laba',
    icon: ArrowLeftRight,
  },
  {
    id: 'comparison',
    label: 'Perbandingan Toko',
    description: 'Non-Star vs Star vs Mall',
    icon: Scale,
  },
  {
    id: 'saved',
    label: 'Daftar SKU',
    description: 'Katalog simulasi tersimpan',
    icon: BookmarkCheck,
  },
  {
    id: 'rates',
    label: 'Referensi Tarif',
    description: 'Kategori A–E & aturan PPN',
    icon: BookOpen,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  savedCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleNav = (id: ActiveTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand Zone */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EE4D2D] text-white font-bold text-sm">
            LS
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            LabaShopee
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Tutup menu navigasi"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors duration-150 ${
                isActive
                  ? 'bg-orange-50/90 text-[#D73A1B]'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#EE4D2D]' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div
                    className={`text-sm leading-tight truncate ${
                      isActive ? 'font-semibold text-slate-900' : 'font-medium'
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">
                    {item.description}
                  </div>
                </div>
              </div>
              {item.id === 'saved' && savedCount > 0 && (
                <span className="font-mono tabular-nums text-xs font-medium text-slate-500 shrink-0">
                  {savedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer Note */}
      <div className="px-5 py-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
        <p className="font-medium text-slate-700">Acuan Tarif Shopee ID</p>
        <p className="mt-1">
          Perhitungan mencakup tarif Kategori A–E, batas maksimal rupiah (cap), biaya proses Rp1.250, dan PPN 11%/12%.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
};
