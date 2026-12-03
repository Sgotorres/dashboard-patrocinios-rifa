import React, { useDeferredValue, useMemo, useState } from 'react';
import { TableFilterBar } from '../components/tables/TableFilterBar';
import { MerchantsDataTable } from '../components/tables/MerchantsDataTable';
import { ExcelExportModal } from '../components/common/ExcelExportModal';
import { PaymentMethodCashbox } from '../components/dashboard/PaymentMethodCashbox';
import type { Merchant } from '../../domain/models/Merchant';
import type { RaffleStats } from '../../domain/models/RaffleStats';
import { sortMerchants, type SortOption } from '../../core/utils/merchantSorter';
import { formatTicketNumber } from '../../core/utils/ticketNumbers';
import { Clock, DollarSign } from 'lucide-react';
import { formatMoney } from '../../core/utils/currencyFormatter';
import {
  calculateCashboxByMethod,
  calculateMerchantCounts,
  calculateOperationalCounts,
  matchesOperationalFilter,
  useMerchantsStore,
  type OperationalFilter,
} from '../stores/useMerchantsStore';
import { useModalStore } from '../stores/useModalStore';

interface Props {
  allMerchants?: Merchant[];
  stats?: RaffleStats | null;
  loading?: boolean;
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

export const AbonosPage: React.FC<Props> = (props) => {
  const storeMerchants = useMerchantsStore((s) => s.merchants);
  const storeLoading = useMerchantsStore((s) => s.loading);
  const storeSearch = useMerchantsStore((s) => s.search);
  const storeSetSearch = useMerchantsStore((s) => s.setSearch);
  const storeSortBy = useMerchantsStore((s) => s.sortBy);
  const storeSetSortBy = useMerchantsStore((s) => s.setSortBy);
  const storeMarkAsPaid = useMerchantsStore((s) => s.markAsPaid);

  const openDetail = useModalStore((s) => s.openDetail);
  const openAbono = useModalStore((s) => s.openAbono);
  const openAddTicket = useModalStore((s) => s.openAddTicket);

  const allMerchants = props.allMerchants ?? storeMerchants;
  const loading = props.loading ?? storeLoading;
  const search = props.search ?? storeSearch;
  const setSearch = props.setSearch ?? storeSetSearch;
  const sortBy = props.sortBy ?? storeSortBy;
  const setSortBy = props.setSortBy ?? storeSetSortBy;
  const onSelectMerchant = props.onSelectMerchant ?? openDetail;
  const onOpenAbono = props.onOpenAbono ?? openAbono;
  const onMarkAsPaid = props.onMarkAsPaid ?? storeMarkAsPaid;
  const onOpenAddTicket = props.onOpenAddTicket ?? (() => openAddTicket(true));

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [operationalFilter, setOperationalFilter] = useState<OperationalFilter>('all');

  const deferredSearch = useDeferredValue(search);

  const pendingBaseMerchants = useMemo(
    () => allMerchants.filter((m) => m.paymentStatus === 'pending'),
    [allMerchants]
  );

  const abonosMerchants = useMemo(() => {
    const query = deferredSearch.toLowerCase().trim();
    const filtered = pendingBaseMerchants
      .filter((m) => matchesOperationalFilter(m, operationalFilter))
      .filter((m) => {
        if (!query) return true;
        const matchesNumber =
          Array.isArray(m.ticketNumbers) &&
          m.ticketNumbers.some((n) => formatTicketNumber(n).includes(query));
        return (
          m.name.toLowerCase().includes(query) ||
          m.phone.toLowerCase().includes(query) ||
          m.address.toLowerCase().includes(query) ||
          matchesNumber
        );
      });

    return sortMerchants(filtered, sortBy);
  }, [pendingBaseMerchants, deferredSearch, operationalFilter, sortBy]);

  const totalAbonadoCOP = useMemo(
    () => abonosMerchants.reduce((sum, m) => sum + m.amountPaid, 0),
    [abonosMerchants]
  );

  const totalRestanteCOP = useMemo(
    () => abonosMerchants.reduce((sum, m) => sum + Math.max(0, m.totalFee - m.amountPaid), 0),
    [abonosMerchants]
  );

  const cashboxByMethod = useMemo(
    () => calculateCashboxByMethod(allMerchants),
    [allMerchants]
  );

  const operationalCounts = useMemo(
    () => calculateOperationalCounts(pendingBaseMerchants),
    [pendingBaseMerchants]
  );

  const derivedCounts = useMemo(() => {
    if (props.counts) return props.counts;
    return calculateMerchantCounts(allMerchants);
  }, [props.counts, allMerchants]);

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white">
                Patrocinadores con Abono
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Con abono
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Comercios con abonos parciales recibidos y saldo pendiente por liquidar en COP
            </p>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 p-3 rounded-xl flex items-center gap-2.5 self-start sm:self-auto">
          <DollarSign className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              COP Abonado / Por Cobrar
            </span>
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black tabular-nums">
              <span className="text-amber-600 dark:text-amber-400">
                {formatMoney(totalAbonadoCOP, true)}
              </span>
              <span className="text-slate-400">/</span>
              <span className="text-rose-600 dark:text-rose-400">
                {formatMoney(totalRestanteCOP, true)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Arqueo / Resumen de Caja por Método de Pago */}
      <PaymentMethodCashbox summary={cashboxByMethod} />

      <TableFilterBar
        activeFilter="pending"
        onSelectFilter={() => {}}
        operationalFilter={operationalFilter}
        onSelectOperationalFilter={setOperationalFilter}
        operationalCounts={operationalCounts}
        search={search}
        onSearchChange={setSearch}
        sortBy={sortBy}
        onSortChange={setSortBy}
        counts={derivedCounts}
        onExportExcel={() => setIsExportOpen(true)}
        showStatusFilters={false}
      />

      <MerchantsDataTable
        merchants={abonosMerchants}
        loading={loading}
        campaignName={props.stats?.campaignName}
        onSelectMerchant={onSelectMerchant}
        onOpenAbono={onOpenAbono}
        onMarkAsPaid={onMarkAsPaid}
        onOpenAddTicket={onOpenAddTicket}
      />

      <ExcelExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        merchants={abonosMerchants}
        stats={props.stats ?? null}
        title="Exportar Patrocinadores con Abono"
        defaultFileName="abonos-patrocinios"
      />
    </div>
  );
};
