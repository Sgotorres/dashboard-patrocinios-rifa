import React, { useDeferredValue, useMemo, useState } from 'react';
import { TableFilterBar } from '../components/tables/TableFilterBar';
import { MerchantsDataTable } from '../components/tables/MerchantsDataTable';
import { ExcelExportModal } from '../components/common/ExcelExportModal';
import type { Merchant } from '../../domain/models/Merchant';
import type { RaffleStats } from '../../domain/models/RaffleStats';
import { sortMerchants, type SortOption } from '../../core/utils/merchantSorter';
import { formatTicketNumber } from '../../core/utils/ticketNumbers';
import { Store, Trash2 } from 'lucide-react';
import {
  calculateMerchantCounts,
  calculateOperationalCounts,
  matchesOperationalFilter,
  useMerchantsStore,
  type FilterStatus,
  type OperationalFilter,
} from '../stores/useMerchantsStore';
import { useModalStore } from '../stores/useModalStore';

interface Props {
  merchants?: Merchant[];
  allMerchants?: Merchant[];
  stats?: RaffleStats | null;
  loading?: boolean;
  filter?: FilterStatus;
  setFilter?: (f: FilterStatus) => void;
  operationalFilter?: OperationalFilter;
  setOperationalFilter?: (op: OperationalFilter) => void;
  search?: string;
  setSearch?: (s: string) => void;
  sortBy?: SortOption;
  setSortBy?: (s: SortOption) => void;
  counts?: { all: number; paid: number; pending: number; unpaid: number };
  onSelectMerchant?: (m: Merchant) => void;
  onOpenAbono?: (m: Merchant) => void;
  onMarkAsPaid?: (id: string) => void;
  onOpenAddTicket?: () => void;
}

export const AllMerchantsPage: React.FC<Props> = (props) => {
  const [isExportOpen, setIsExportOpen] = useState(false);

  const storeMerchants = useMerchantsStore((s) => s.merchants);
  const storeLoading = useMerchantsStore((s) => s.loading);
  const storeFilter = useMerchantsStore((s) => s.filter);
  const storeSetFilter = useMerchantsStore((s) => s.setFilter);
  const storeOperationalFilter = useMerchantsStore((s) => s.operationalFilter);
  const storeSetOperationalFilter = useMerchantsStore((s) => s.setOperationalFilter);
  const storeSearch = useMerchantsStore((s) => s.search);
  const storeSetSearch = useMerchantsStore((s) => s.setSearch);
  const storeSortBy = useMerchantsStore((s) => s.sortBy);
  const storeSetSortBy = useMerchantsStore((s) => s.setSortBy);
  const storeMarkAsPaid = useMerchantsStore((s) => s.markAsPaid);
  const storeDeleteMerchant = useMerchantsStore((s) => s.deleteMerchant);
  const storeClearAllMerchants = useMerchantsStore((s) => s.clearAllMerchants);

  const openDetail = useModalStore((s) => s.openDetail);
  const openAbono = useModalStore((s) => s.openAbono);
  const openAddTicket = useModalStore((s) => s.openAddTicket);

  const allMerchants = props.allMerchants ?? storeMerchants;
  const loading = props.loading ?? storeLoading;
  const filter = props.filter ?? storeFilter;
  const setFilter = props.setFilter ?? storeSetFilter;
  const operationalFilter = props.operationalFilter ?? storeOperationalFilter;
  const setOperationalFilter = props.setOperationalFilter ?? storeSetOperationalFilter;
  const search = props.search ?? storeSearch;
  const setSearch = props.setSearch ?? storeSetSearch;
  const sortBy = props.sortBy ?? storeSortBy;
  const setSortBy = props.setSortBy ?? storeSetSortBy;
  const onSelectMerchant = props.onSelectMerchant ?? openDetail;
  const onOpenAbono = props.onOpenAbono ?? openAbono;
  const onMarkAsPaid = props.onMarkAsPaid ?? storeMarkAsPaid;
  const onOpenAddTicket = props.onOpenAddTicket ?? (() => openAddTicket(true));

  const deferredSearch = useDeferredValue(search);

  const displayMerchants = useMemo(() => {
    if (props.merchants && !props.allMerchants) {
      return props.merchants;
    }

    const query = deferredSearch.toLowerCase().trim();
    const filtered = allMerchants.filter((m) => {
      const matchesFilter = filter === 'all' || m.paymentStatus === filter;
      const matchesOperational = matchesOperationalFilter(m, operationalFilter);
      const matchesNumber =
        Array.isArray(m.ticketNumbers) &&
        m.ticketNumbers.some((n) => formatTicketNumber(n).includes(query));
      const matchesSearch =
        !query ||
        m.name.toLowerCase().includes(query) ||
        m.phone.toLowerCase().includes(query) ||
        m.address.toLowerCase().includes(query) ||
        (m.socialUrl && m.socialUrl.toLowerCase().includes(query)) ||
        matchesNumber;
      return matchesFilter && matchesOperational && matchesSearch;
    });

    return sortMerchants(filtered, sortBy);
  }, [
    props.merchants,
    props.allMerchants,
    allMerchants,
    deferredSearch,
    filter,
    operationalFilter,
    sortBy,
  ]);

  const derivedCounts = useMemo(() => {
    if (props.counts) return props.counts;
    return calculateMerchantCounts(allMerchants);
  }, [props.counts, allMerchants]);

  const operationalCounts = useMemo(
    () => calculateOperationalCounts(allMerchants),
    [allMerchants]
  );

  const handleClearAll = async () => {
    const confirmed = window.confirm(
      `¿ATENCIÓN: Estás a punto de eliminar TODOS los patrocinadores (${allMerchants.length})?\nEsta acción liberará todos los números del tablero y no se puede deshacer.`
    );
    if (!confirmed) return;
    await storeClearAllMerchants();
  };

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-700 dark:text-slate-200">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white">
              Directorio de Patrocinadores
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {allMerchants.length} comercio(s) registrados con espacios 00–99
            </p>
          </div>
        </div>

        {allMerchants.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900 text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
            title="Eliminar todos los patrocinadores registrados"
          >
            <Trash2 className="w-4 h-4" />
            <span>Vaciar lista</span>
          </button>
        )}
      </div>

      <TableFilterBar
        activeFilter={filter}
        onSelectFilter={setFilter}
        operationalFilter={operationalFilter}
        onSelectOperationalFilter={setOperationalFilter}
        operationalCounts={operationalCounts}
        search={search}
        onSearchChange={setSearch}
        sortBy={sortBy}
        onSortChange={setSortBy}
        counts={derivedCounts}
        onExportExcel={() => setIsExportOpen(true)}
      />

      <MerchantsDataTable
        merchants={displayMerchants}
        loading={loading}
        campaignName={props.stats?.campaignName}
        onSelectMerchant={onSelectMerchant}
        onOpenAbono={onOpenAbono}
        onMarkAsPaid={onMarkAsPaid}
        onOpenAddTicket={onOpenAddTicket}
        onDeleteMerchant={async (id) => {
          await storeDeleteMerchant(id);
        }}
      />

      <ExcelExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        merchants={displayMerchants}
        stats={props.stats ?? null}
        title="Exportar Patrocinadores"
        defaultFileName="patrocinadores-rifa"
      />
    </div>
  );
};
