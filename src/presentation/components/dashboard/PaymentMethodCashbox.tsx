import React, { useState } from 'react';
import { Wallet, ChevronDown, ChevronUp } from 'lucide-react';
import type { CashboxByMethodSummary } from '../../stores/useMerchantsStore';
import { formatMoney } from '../../../core/utils/currencyFormatter';

interface Props {
  summary: CashboxByMethodSummary;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

export const PaymentMethodCashbox: React.FC<Props> = ({
  summary,
  collapsible = false,
  defaultExpanded = true,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
            <Wallet className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-white">
              Arqueo de Caja por Método de Pago (COP)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              Hoy:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {formatMoney(summary.totalTodayCOP, true)}
              </strong>{' '}
              ({summary.countToday} mov.) &bull; Acumulado:{' '}
              <strong className="text-slate-900 dark:text-white">
                {formatMoney(summary.totalAccumulatedCOP, true)}
              </strong>{' '}
              ({summary.countAccumulated} mov.)
            </p>
          </div>
        </div>

        {collapsible && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors"
          >
            <span>{expanded ? 'Ocultar desglose' : 'Ver desglose'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {(!collapsible || expanded) && (
        <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-3">
            {summary.items.map((item) => (
              <div
                key={item.method}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700/70 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#0F172A] dark:text-white">
                    {item.method}
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 tabular-nums">
                    {item.countAccumulated} mov.
                  </span>
                </div>

                <div className="tabular-nums">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Total acumulado
                  </div>
                  <div className="text-sm font-black text-[#0F172A] dark:text-white">
                    {formatMoney(item.totalAccumulated)}
                  </div>
                </div>

                <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">Hoy:</span>
                  <span
                    className={`font-bold ${
                      item.totalToday > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {formatMoney(item.totalToday)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
