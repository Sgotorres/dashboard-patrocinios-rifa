import React, { useDeferredValue, useMemo, useState } from 'react';
import { TicketProgressBar } from '../components/dashboard/TicketProgressBar';
import { FinanceSummaryCards } from '../components/dashboard/FinanceSummaryCards';
import { PaymentMethodCashbox } from '../components/dashboard/PaymentMethodCashbox';
import { TableFilterBar } from '../components/tables/TableFilterBar';
import { MerchantsDataTable } from '../components/tables/MerchantsDataTable';
import { ExcelExportModal } from '../components/common/ExcelExportModal';
import type { RaffleStats } from '../../domain/models/RaffleStats';
import type { Merchant } from '../../domain/models/Merchant';
import { sortMerchants, type SortOption } from '../../core/utils/merchantSorter';
import { formatTicketNumber } from '../../core/utils/ticketNumbers';
import {
  calculateCashboxByMethod,
  calculateCashboxToday,
  calculateMerchantCounts,
  calculateMerchantFinances,
  calculateOperationalCounts,
  matchesOperationalFilter,
  useMerchantsStore,
  type FilterStatus,
  type MerchantFinances,
  type OperationalFilter,
} from '../stores/useMerchantsStore';
import { useModalStore } from '../stores/useModalStore';
import { useTicketStats } from '../hooks/useTicketStats';

interface Props {
  stats?: RaffleStats | null;
  percentage?: number;
  remainingTickets?: number;
  onOpenConfig?: () => void;
  onOpenAddTicket?: () => void;
  finances?: MerchantFinances;
  todayCashbox?: {
    totalTodayCOP: number;
    countToday: number;
  };
  merchants?: Merchant[];
  allMerchants?: Merchant[];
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
}

export const DashboardOverviewPage: React.FC<Props> = (props) => {
  const [isExportOpen, setIsExportOpen] = useState(false);

  const ticketStats = useTicketStats();
  const stats = props.stats !== undefined ? props.stats : ticketStats.stats;
  const percentage = props.percentage !== undefined ? props.percentage : ticketStats.percentage;
  const remainingTickets =
    props.remainingTickets !== undefined ? props.remainingTickets : ticketStats.remainingTickets;

  const openConfig = useModalStore((s) => s.openConfig);
  const openAddTicket = useModalStore((s) => s.openAddTicket);
  const openDetailModal = useModalStore((s) => s.openDetail);
  const openAbonoModal = useModalStore((s) => s.openAbono);

  const onOpenConfig = props.onOpenConfig ?? (() => openConfig(true));
  const onOpenAddTicket = props.onOpenAddTicket ?? (() => openAddTicket(true));
  const onSelectMerchant = props.onSelectMerchant ?? openDetailModal;
  const onOpenAbono = props.onOpenAbono ?? openAbonoModal;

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
  const onMarkAsPaid = props.onMarkAsPaid ?? storeMarkAsPaid;

  const finances = useMemo(() => {
    if (props.finances) return props.finances;
    return calculateMerchantFinances(allMerchants);
  }, [props.finances, allMerchants]);

  const todayCashbox = useMemo(() => {
    if (props.todayCashbox) return props.todayCashbox;
    return calculateCashboxToday(allMerchants);
  }, [props.todayCashbox, allMerchants]);

  const cashboxByMethod = useMemo(
    () => calculateCashboxByMethod(allMerchants),
    [allMerchants]
  );

  const counts = useMemo(() => {
    if (props.counts) return props.counts;
    return calculateMerchantCounts(allMerchants);
  }, [props.counts, allMerchants]);

  const operationalCounts = useMemo(
    () => calculateOperationalCounts(allMerchants),
    [allMerchants]
  );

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

  return (
    <div className="space-y-5">
      {/* Progreso de espacios 00–99 */}
      <TicketProgressBar
        stats={stats}
        percentage={percentage}
        remainingTickets={remainingTickets}
        onOpenConfig={onOpenConfig}
      />

      {/* Resumen financiero en COP */}
      <FinanceSummaryCards
        finances={finances}
        todayCashbox={todayCashbox}
        counts={{
          all: allMerchants.length,
        }}
      />

      {/* Arqueo de Caja colapsable por método de pago */}
      <PaymentMethodCashbox
        summary={cashboxByMethod}
        collapsible
        defaultExpanded={false}
      />

      {/* Tabla principal de patrocinadores */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0F172A] dark:text-white tracking-tight">
            Patrocinios Registrados ({displayMerchants.length})
          </h3>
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
          counts={counts}
          onExportExcel={() => setIsExportOpen(true)}
        />

        <MerchantsDataTable
          merchants={displayMerchants}
          loading={loading}
          campaignName={stats?.campaignName}
          onSelectMerchant={onSelectMerchant}
          onOpenAbono={onOpenAbono}
          onMarkAsPaid={onMarkAsPaid}
          onOpenAddTicket={onOpenAddTicket}
          onDeleteMerchant={async (id) => {
            await storeDeleteMerchant(id);
            await ticketStats.refresh();
          }}
        />
      </section>

      <ExcelExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        merchants={allMerchants}
        stats={stats}
        title="Exportar Control de Patrocinios"
        defaultFileName="reporte-patrocinios"
      />
    </div>
  );
};
