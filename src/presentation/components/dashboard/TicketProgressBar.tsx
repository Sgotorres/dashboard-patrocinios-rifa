import React from 'react';
import { Link } from 'react-router-dom';
import { Settings2, ShieldCheck, Megaphone, Grid3X3 } from 'lucide-react';
import type { RaffleStats } from '../../../domain/models/RaffleStats';
import { MAX_RAFFLE_TICKETS } from '../../../core/utils/ticketNumbers';

interface Props {
  stats: RaffleStats | null;
  percentage: number;
  remainingTickets: number;
  onOpenConfig: () => void;
}

export const TicketProgressBar: React.FC<Props> = ({
  stats,
  percentage,
  remainingTickets,
  onOpenConfig,
}) => {
  const sold = stats?.ticketsSold ?? 0;
  const total = stats?.totalTickets ?? MAX_RAFFLE_TICKETS;

  const barColor =
    percentage >= 100
      ? 'bg-emerald-600'
      : percentage >= 50
      ? 'bg-emerald-700'
      : 'bg-slate-800 dark:bg-emerald-600';

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-700 dark:text-slate-200">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white tracking-tight">
                Espacios de Campaña (00–99)
              </h2>
              <button
                type="button"
                onClick={onOpenConfig}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                title="Configurar campaña y precios base"
              >
                <Settings2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>{stats?.campaignName || 'Control de Patrocinios & Rifa'}</span>
            </p>
          </div>
        </div>

        {/* Contador y enlace discreto al tablero */}
        <div className="flex items-center justify-between sm:justify-end gap-4">
          <div className="text-left sm:text-right">
            <div className="text-2xl sm:text-3xl font-black text-[#0F172A] dark:text-white leading-none tabular-nums">
              {sold}{' '}
              <span className="text-slate-400 text-base font-semibold tabular-nums">
                / {total}
              </span>
            </div>
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {percentage}% ocupado ({remainingTickets} disponibles)
            </div>
          </div>

          <Link
            to="/tablero"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Ver tablero</span>
          </Link>
        </div>
      </div>

      {/* Progress Bar Track */}
      <div className="pt-4 space-y-2">
        <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-[#E2E8F0] dark:border-slate-700">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          <span className="font-semibold">00</span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {sold} espacios asignados con patrocinadores
          </span>
          <span className="font-semibold">{total} espacios</span>
        </div>
      </div>
    </div>
  );
};
