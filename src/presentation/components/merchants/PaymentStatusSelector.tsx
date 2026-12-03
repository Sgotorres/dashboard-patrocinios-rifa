import React from 'react';
import { FileText } from 'lucide-react';
import {
  PAYMENT_METHODS,
  type PaymentMethod,
  type PaymentStatus,
} from '../../../domain/models/Merchant';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import { FormattedMoneyInput } from '../common/FormattedMoneyInput';

interface Props {
  status: PaymentStatus;
  onChange: (status: PaymentStatus) => void;
  initialAbono: number;
  onAbonoChange: (val: number) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  paymentNote: string;
  onPaymentNoteChange: (note: string) => void;
  totalAmount: number;
}

export const PaymentStatusSelector: React.FC<Props> = ({
  status,
  onChange,
  initialAbono,
  onAbonoChange,
  paymentMethod,
  onPaymentMethodChange,
  paymentNote,
  onPaymentNoteChange,
  totalAmount,
}) => {
  const pendingBalance = Math.max(0, totalAmount - initialAbono);
  const isAbonoInvalid =
    status === 'pending' && (initialAbono <= 0 || initialAbono >= totalAmount);

  const options: {
    key: PaymentStatus;
    label: string;
    dotClass: string;
    activeClass: string;
  }[] = [
    {
      key: 'unpaid',
      label: 'Pendiente',
      dotClass: 'bg-rose-600',
      activeClass: 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border-rose-500',
    },
    {
      key: 'pending',
      label: 'Con abono',
      dotClass: 'bg-amber-500',
      activeClass:
        'bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200 border-amber-500',
    },
    {
      key: 'paid',
      label: 'Pagado',
      dotClass: 'bg-emerald-600',
      activeClass:
        'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-600',
    },
  ];

  return (
    <div className="space-y-3">
      <div>
        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          Estado de Pago Inicial
        </label>
        <div className="grid grid-cols-3 gap-2">
          {options.map((opt) => {
            const isActive = status === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChange(opt.key)}
                className={`py-2 px-2.5 rounded-xl font-bold border text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  isActive
                    ? opt.activeClass
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {status === 'pending' && (
        <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-amber-900 dark:text-amber-200 mb-1">
                Monto abonado hoy (COP) *
              </label>
              <FormattedMoneyInput
                value={initialAbono}
                onValueChange={onAbonoChange}
                placeholder="25.000"
                required
                className="w-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg px-3 py-1.5 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-amber-900 dark:text-amber-200 mb-1">
                Método de pago
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => onPaymentMethodChange(e.target.value as PaymentMethod)}
                className="w-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-amber-600 cursor-pointer"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-amber-900 dark:text-amber-200 mb-1">
              Nota / Referencia del pago (Opcional)
            </label>
            <div className="relative">
              <FileText className="w-3.5 h-3.5 text-amber-700/60 dark:text-amber-300/60 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={paymentNote}
                onChange={(e) => onPaymentNoteChange(e.target.value)}
                placeholder="Ej: Entregó $25 USD a tasa 4.000 / Nequi #4821"
                className="w-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg pl-8 pr-3 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-amber-200/80 dark:border-amber-800/60 text-xs">
            <span className="font-semibold text-amber-900 dark:text-amber-300">
              Saldo pendiente = Total - Abono:
            </span>
            <span className="font-extrabold text-rose-700 dark:text-rose-400 tabular-nums">
              {formatMoney(pendingBalance, true)}
            </span>
          </div>

          {isAbonoInvalid && (
            <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
              El abono debe ser mayor a 0 y menor que el total ({formatMoney(totalAmount)}).
            </p>
          )}
        </div>
      )}

      {status === 'paid' && (
        <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="font-bold text-emerald-900 dark:text-emerald-200 block">
                Método de pago recibido
              </span>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                Se registrará pago completo por {formatMoney(totalAmount, true)}
              </span>
            </div>
            <select
              value={paymentMethod}
              onChange={(e) => onPaymentMethodChange(e.target.value as PaymentMethod)}
              className="bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-emerald-700 cursor-pointer"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-emerald-900 dark:text-emerald-200 mb-1">
              Nota / Referencia del pago (Opcional)
            </label>
            <div className="relative">
              <FileText className="w-3.5 h-3.5 text-emerald-700/60 dark:text-emerald-300/60 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={paymentNote}
                onChange={(e) => onPaymentNoteChange(e.target.value)}
                placeholder="Ej: Entregó $25 USD a tasa 4.000 / Transferencia Bancolombia"
                className="w-full bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg pl-8 pr-3 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-700"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
