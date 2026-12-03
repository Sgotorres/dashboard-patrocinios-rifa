import React, { useDeferredValue, useMemo, useState } from 'react';
import { TableFilterBar } from '../components/tables/TableFilterBar';
import { MerchantsDataTable } from '../components/tables/MerchantsDataTable';
import { ExcelExportModal } from '../components/common/ExcelExportModal';
import type { Merchant } from '../../domain/models/Merchant';
import type { RaffleStats } from '../../domain/models/RaffleStats';
import { sortMerchants, type SortOption } from '../../core/utils/merchantSorter';
import { formatTicketNumber } from '../../core/utils/ticketNumbers';
import { AlertTriangle, DollarSign, MessageCircle } from 'lucide-react';
import { formatMoney } from '../../core/utils/currencyFormatter';
import { buildDebtReminderMessage, buildWhatsAppUrl } from '../../core/utils/whatsappUtils';
import {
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

export const DebtorsPage: React.FC<Props> = (props) => {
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

  const unpaidBaseMerchants = useMemo(
    () => allMerchants.filter((m) => m.paymentStatus === 'unpaid'),
    [allMerchants]
  );

  const debtors = useMemo(() => {
    const query = deferredSearch.toLowerCase().trim();
    const filtered = unpaidBaseMerchants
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
  }, [unpaidBaseMerchants, deferredSearch, operationalFilter, sortBy]);

  const totalDebtCOP = useMemo(
    () => debtors.reduce((sum, m) => sum + Math.max(0, m.totalFee - m.amountPaid), 0),
    [debtors]
  );

  // Comercios en mora o con saldo pendiente (unpaid + pending) para cobranza rápida
  const allCollectible = useMemo(() => {
    return allMerchants
      .filter((m) => m.totalFee - m.amountPaid > 0)
      .sort((a, b) => (b.totalFee - b.amountPaid) - (a.totalFee - a.amountPaid));
  }, [allMerchants]);

  const operationalCounts = useMemo(
    () => calculateOperationalCounts(unpaidBaseMerchants),
    [unpaidBaseMerchants]
  );

  const derivedCounts = useMemo(() => {
    if (props.counts) return props.counts;
    return calculateMerchantCounts(allMerchants);
  }, [props.counts, allMerchants]);

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white">
                Patrocinadores Pendientes
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                Pendiente
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Comercios con espacios reservados sin abono inicial registrado
            </p>
          </div>
        </div>

        {/* Saldo pendiente total en COP */}
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 p-3 rounded-xl flex items-center gap-2.5 self-start sm:self-auto">
          <DollarSign className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
              Total Pendiente (COP)
            </span>
            <div className="text-sm sm:text-base font-black text-rose-600 dark:text-rose-400 tabular-nums">
              {formatMoney(totalDebtCOP, true)}
            </div>
          </div>
        </div>
      </div>

      {/* Modo Cobranza Rápida por WhatsApp */}
      {allCollectible.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl p-4 shadow-xs space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h3 className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-white">
                Modo Cobranza Rápida por WhatsApp
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {allCollectible.length} comercio(s) con saldo por cobrar
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {allCollectible.slice(0, 6).map((m) => {
              const debt = Math.max(0, m.totalFee - m.amountPaid);
              const waUrl = buildWhatsAppUrl(
                m.phone,
                buildDebtReminderMessage(m, props.stats?.campaignName)
              );
              if (!waUrl) return null;
              return (
                <a
                  key={m.id}
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span className="truncate max-w-[150px] font-bold">{m.name}</span>
                  <span className="text-[11px] font-extrabold text-rose-700 dark:text-rose-400 tabular-nums">
                    {formatMoney(debt)}
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      )}

      <TableFilterBar
        activeFilter="unpaid"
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
        merchants={debtors}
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
        merchants={debtors}
        stats={props.stats ?? null}
        title="Exportar Patrocinadores Pendientes"
        defaultFileName="pendientes-patrocinios"
      />
    </div>
  );
};
