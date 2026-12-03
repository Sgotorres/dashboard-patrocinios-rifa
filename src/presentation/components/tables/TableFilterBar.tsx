import React from 'react';
import { Search, ArrowUpDown, FileSpreadsheet, ImageOff, MegaphoneOff, AlertCircle } from 'lucide-react';
import type { FilterStatus, OperationalCounts, OperationalFilter } from '../../stores/useMerchantsStore';
import type { SortOption } from '../../../core/utils/merchantSorter';

interface Props {
  activeFilter: FilterStatus;
  onSelectFilter: (filter: FilterStatus) => void;
  operationalFilter?: OperationalFilter;
  onSelectOperationalFilter?: (opFilter: OperationalFilter) => void;
  operationalCounts?: OperationalCounts;
  search: string;
  onSearchChange: (val: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  counts: { all: number; paid: number; pending: number; unpaid: number };
  onExportExcel?: () => void;
  showStatusFilters?: boolean;
}

export const TableFilterBar: React.FC<Props> = ({
  activeFilter,
  onSelectFilter,
  operationalFilter = 'all',
  onSelectOperationalFilter,
  operationalCounts,
  search,
  onSearchChange,
  sortBy,
  onSortChange,
  counts,
  onExportExcel,
  showStatusFilters = true,
}) => {
  const tabs: {
    key: FilterStatus;
    label: string;
    count: number;
    dotClass?: string;
    activeStyle: string;
  }[] = [
    {
      key: 'all',
      label: 'Todos',
      count: counts.all,
      activeStyle: 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs',
    },
    {
      key: 'paid',
      label: 'Pagado',
      count: counts.paid,
      dotClass: 'bg-emerald-600',
      activeStyle: 'bg-emerald-700 text-white shadow-xs',
    },
    {
      key: 'pending',
      label: 'Con abono',
      count: counts.pending,
      dotClass: 'bg-amber-500',
      activeStyle: 'bg-amber-100 text-amber-950 border border-amber-300 font-bold',
    },
    {
      key: 'unpaid',
      label: 'Pendiente',
      count: counts.unpaid,
      dotClass: 'bg-rose-600',
      activeStyle: 'bg-rose-600 text-white shadow-xs',
    },
  ];

  const operationalChips: {
    key: OperationalFilter;
    label: string;
    count?: number;
    icon?: React.ReactNode;
  }[] = [
    {
      key: 'all',
      label: 'Todos',
      count: operationalCounts?.all,
    },
    {
      key: 'no-logo',
      label: 'Sin logo',
      count: operationalCounts?.noLogo,
      icon: <ImageOff className="w-3 h-3" />,
    },
    {
      key: 'inactive-ad',
      label: 'Publicidad sin activar',
      count: operationalCounts?.inactiveAd,
      icon: <MegaphoneOff className="w-3 h-3" />,
    },
    {
      key: 'paid-pending-ad',
      label: 'Pagados con pauta pendiente',
      count: operationalCounts?.paidPendingAd,
      icon: <AlertCircle className="w-3 h-3" />,
    },
  ];

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Tabs de Estado de Pago */}
        <div className="flex flex-wrap items-center gap-2">
          {showStatusFilters && (
            <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-x-auto shadow-xs">
              {tabs.map((tab) => {
                const isActive = activeFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onSelectFilter(tab.key)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? tab.activeStyle
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tab.dotClass && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isActive && tab.key !== 'pending' ? 'bg-white' : tab.dotClass
                        }`}
                      />
                    )}
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                        isActive
                          ? 'bg-black/15 text-inherit'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Search, Sort and Single Discrete Export Button */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar comercio, tel. o número (00–99)..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl pl-8 pr-16 py-2 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-700 shadow-xs"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 hidden sm:inline font-mono">
              Ctrl+K
            </span>
          </div>

          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl px-2 py-1 shadow-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="bg-transparent text-slate-700 dark:text-slate-300 font-semibold focus:outline-none cursor-pointer py-1"
            >
              <option value="recent">Más recientes</option>
              <option value="debt-desc">Mayor deuda</option>
              <option value="paid-desc">Mayor abono</option>
              <option value="tickets-desc">Más espacios</option>
              <option value="name">Nombre (A-Z)</option>
            </select>
          </div>

          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 font-semibold rounded-xl shadow-xs cursor-pointer whitespace-nowrap transition-colors"
              title="Exportar listado a Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span className="hidden sm:inline">Exportar Excel</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtro rápido operativo de Pauta Pendiente */}
      {onSelectOperationalFilter && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
            Pauta operativa:
          </span>
          {operationalChips.map((chip) => {
            const isActive = operationalFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => onSelectOperationalFilter(chip.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? chip.key === 'all'
                      ? 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-100 shadow-xs'
                      : 'bg-amber-100 dark:bg-amber-950/70 text-amber-950 dark:text-amber-200 border-amber-400 dark:border-amber-700 shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {chip.icon}
                <span>{chip.label}</span>
                {chip.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                      isActive
                        ? 'bg-black/10 text-inherit'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {chip.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
