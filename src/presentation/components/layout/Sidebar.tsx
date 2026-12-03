import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  AlertTriangle,
  Clock,
  Ticket,
  Grid3X3,
  X,
} from 'lucide-react';
import { ThemeToggle } from '../common/ThemeToggle';
import { calculateMerchantCounts, useMerchantsStore } from '../../stores/useMerchantsStore';
import { MAX_RAFFLE_TICKETS } from '../../../core/utils/ticketNumbers';

export type ActiveTab = 'dashboard' | 'board' | 'all-merchants' | 'debtors' | 'abonos';

interface Props {
  activeTab?: ActiveTab;
  onSelectTab?: (tab: ActiveTab) => void;
  counts?: { all: number; paid: number; pending: number; unpaid: number };
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<Props> = ({
  activeTab: propActiveTab,
  onSelectTab,
  counts: propCounts,
  isOpenMobile,
  onCloseMobile,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const storeMerchants = useMerchantsStore((s) => s.merchants);
  const counts = propCounts ?? calculateMerchantCounts(storeMerchants);
  const soldSpaces = storeMerchants.reduce((acc, m) => acc + m.ticketsCount, 0);

  const getTabFromPath = (pathname: string): ActiveTab => {
    if (pathname === '/tablero') return 'board';
    if (pathname === '/patrocinadores') return 'all-merchants';
    if (pathname === '/deudores') return 'debtors';
    if (pathname === '/abonos') return 'abonos';
    return 'dashboard';
  };

  const activeTab = propActiveTab ?? getTabFromPath(location.pathname);

  const navItems: {
    id: ActiveTab;
    path: string;
    label: string;
    icon: React.ElementType;
    badge?: string | number;
    badgeColor?: string;
  }[] = [
    {
      id: 'dashboard',
      path: '/',
      label: 'Resumen General',
      icon: LayoutDashboard,
    },
    {
      id: 'board',
      path: '/tablero',
      label: 'Tablero de Números',
      icon: Grid3X3,
      badge: `${soldSpaces}/${MAX_RAFFLE_TICKETS}`,
      badgeColor:
        'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    },
    {
      id: 'all-merchants',
      path: '/patrocinadores',
      label: 'Patrocinadores',
      icon: Store,
      badge: counts.all,
      badgeColor: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    },
    {
      id: 'debtors',
      path: '/deudores',
      label: 'Pendientes',
      icon: AlertTriangle,
      badge: counts.unpaid,
      badgeColor: 'bg-rose-600 text-white font-bold',
    },
    {
      id: 'abonos',
      path: '/abonos',
      label: 'Con abono',
      icon: Clock,
      badge: counts.pending,
      badgeColor: 'bg-amber-400 text-amber-950 font-bold',
    },
  ];

  const handleNavClick = (item: (typeof navItems)[number]) => {
    if (onSelectTab) {
      onSelectTab(item.id);
    }
    navigate(item.path);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-white dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isOpenMobile ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="p-4 sm:p-5 flex-1 flex flex-col">
          {/* Logo Header */}
          <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 dark:bg-emerald-700 flex items-center justify-center text-white shadow-xs">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-extrabold text-sm text-[#0F172A] dark:text-white tracking-tight">
                  Control de Patrocinios
                </h1>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Campaña &amp; Rifa 00–99
                </p>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 md:hidden cursor-pointer"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1 pt-4 flex-1">
            <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500 px-3 block pb-1">
              Navegación
            </span>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                        item.badgeColor || 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info & Theme Toggle */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Apariencia
            </span>
            <ThemeToggle showLabel={false} />
          </div>
        </div>
      </aside>
    </>
  );
};
