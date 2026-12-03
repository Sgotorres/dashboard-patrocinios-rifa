import React from 'react';
import { Ticket } from 'lucide-react';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import { MAX_RAFFLE_TICKETS } from '../../../core/utils/ticketNumbers';
import { FormattedMoneyInput } from '../common/FormattedMoneyInput';

interface Props {
  ticketsCount: string;
  ticketPrice: number;
  totalAmount: number;
  maxTickets?: number;
  onTicketsChange: (val: string) => void;
  onPriceChange: (val: number) => void;
}

export const TicketPricingFields: React.FC<Props> = ({
  ticketsCount,
  ticketPrice,
  totalAmount,
  maxTickets = MAX_RAFFLE_TICKETS,
  onTicketsChange,
  onPriceChange,
}) => {
  return (
    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 rounded-xl space-y-3">
      <div className="flex items-center justify-between text-slate-800 dark:text-slate-200 font-bold">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          <span>Espacios y Valor del Patrocinio</span>
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 font-bold text-slate-600 dark:text-slate-300">
          Pesos (COP)
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
            Cantidad de Espacios
          </label>
          <input
            type="number"
            min="1"
            max={Math.max(1, maxTickets)}
            required
            value={ticketsCount}
            onChange={(e) => onTicketsChange(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-emerald-700"
          />
          <span className="text-[10px] text-slate-400 tabular-nums">
            Máx. {maxTickets} disponibles
          </span>
        </div>

        <div>
          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
            Precio por Espacio (COP)
          </label>
          <FormattedMoneyInput
            value={ticketPrice}
            onValueChange={onPriceChange}
            placeholder="50.000"
            required
            className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-700"
          />
        </div>

        <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-800 flex flex-col justify-center">
          <span className="text-[10px] text-slate-500">Total a Pagar</span>
          <span className="text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-400 truncate tabular-nums">
            {formatMoney(totalAmount)}
          </span>
        </div>
      </div>
    </div>
  );
};
