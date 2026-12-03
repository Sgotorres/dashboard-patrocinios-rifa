import React from 'react';
import { DollarSign, AlertCircle, Building2, TrendingUp, CalendarCheck } from 'lucide-react';
import type { MerchantFinances } from '../../stores/useMerchantsStore';
import { formatMoney } from '../../../core/utils/currencyFormatter';

interface Props {
  finances: MerchantFinances;
  todayCashbox: {
    totalTodayCOP: number;
    countToday: number;
  };
  counts: {
    all: number;
  };
}

export const FinanceSummaryCards: React.FC<Props> = ({
  finances,
  todayCashbox,
  counts,
}) => {
  const sponsorsLabel =
    counts.all === 1 ? '1 patrocinador en total' : `${counts.all} patrocinadores en total`;
  const movementsLabel =
    todayCashbox.countToday === 1
      ? '1 movimiento hoy'
      : `${todayCashbox.countToday} movimientos hoy`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
      {/* Cobrado Hoy (Arqueo Diario Real) */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-700/40 dark:border-emerald-700/60 p-4 rounded-2xl shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              Cobrado Hoy
            </p>
          </div>
          <p className="text-xl sm:text-2xl font-black mt-1 text-[#0F172A] dark:text-white tabular-nums">
            {formatMoney(todayCashbox.totalTodayCOP)}
          </p>
          <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {movementsLabel}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-700 text-white shadow-xs">
          <CalendarCheck className="w-5 h-5" />
        </div>
      </div>

      {/* Total Recaudado Acumulado */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 rounded-2xl shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Recaudado
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-white mt-1 tabular-nums">
            {formatMoney(finances.totalRaised)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Dinero en caja acumulado (COP)</p>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
          <DollarSign className="w-5 h-5" />
        </div>
      </div>

      {/* Saldo Por Cobrar */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 rounded-2xl shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Saldo por Cobrar
          </p>
          <p className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {formatMoney(finances.pendingReceivable)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Saldos pendientes en COP</p>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900">
          <AlertCircle className="w-5 h-5" />
        </div>
      </div>

      {/* Patrocinadores Activos */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 rounded-2xl shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Patrocinadores Activos
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-white mt-1 tabular-nums">
            {counts.all}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">{sponsorsLabel}</p>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700">
          <Building2 className="w-5 h-5" />
        </div>
      </div>

      {/* Total Facturado */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-4 rounded-2xl shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Facturado
          </p>
          <p className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-white mt-1 tabular-nums">
            {formatMoney(finances.totalInvoiced)}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Total pactado en campaña (COP)</p>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700">
          <TrendingUp className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
