import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { FormattedMoneyInput } from '../common/FormattedMoneyInput';
import { PaymentReceiptCard } from '../common/PaymentReceiptCard';
import {
  PAYMENT_METHODS,
  type Merchant,
  type PaymentMethod,
} from '../../../domain/models/Merchant';
import { DollarSign, FileText, CheckCircle2, CreditCard } from 'lucide-react';
import { formatMoney } from '../../../core/utils/currencyFormatter';

interface Props {
  merchant: Merchant | null;
  isOpen: boolean;
  campaignName?: string;
  onClose: () => void;
  onSubmit: (
    id: string,
    amount: number,
    note?: string,
    method?: PaymentMethod
  ) => Promise<Merchant>;
}

export const QuickAbonoModal: React.FC<Props> = ({
  merchant,
  isOpen,
  campaignName,
  onClose,
  onSubmit,
}) => {
  const [amount, setAmount] = useState<number>(0);
  const [method, setMethod] = useState<PaymentMethod>('Efectivo');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{
    merchant: Merchant;
    amount: number;
    method: PaymentMethod;
  } | null>(null);

  if (!merchant) return null;

  const remaining = Math.max(0, merchant.totalFee - merchant.amountPaid);

  const handleClose = () => {
    setAmount(0);
    setMethod('Efectivo');
    setNote('');
    setReceipt(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) return;
    setSubmitting(true);
    try {
      const updated = await onSubmit(
        merchant.id,
        amount,
        note.trim() || undefined,
        method
      );
      setReceipt({
        merchant: updated,
        amount: Math.min(amount, remaining),
        method,
      });
      setAmount(0);
      setNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={receipt ? 'Abono Registrado' : 'Registrar Abono'}
      subtitle={`${merchant.name} (COP)`}
      maxWidth="sm"
    >
      <div className="space-y-4 text-xs">
        {receipt ? (
          <div className="space-y-4 py-1 text-center">
            <div className="flex items-center justify-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span className="tabular-nums">
                Pago de {formatMoney(receipt.amount, true)} aplicado
              </span>
            </div>

            <PaymentReceiptCard
              merchant={receipt.merchant}
              campaignName={campaignName}
              paymentAmount={receipt.amount}
              paymentMethod={receipt.method}
            />

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <>
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl space-y-1.5 border border-[#E2E8F0] dark:border-slate-700/60 tabular-nums">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Total Pautado:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatMoney(merchant.totalFee, true)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Abonado Previamente:</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {formatMoney(merchant.amountPaid, true)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700 font-bold">
                <span className="text-slate-700 dark:text-slate-300">Saldo pendiente:</span>
                <span className="text-rose-600 dark:text-rose-400 text-sm">
                  {formatMoney(remaining, true)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Monto a Abonar (COP) *
                </label>
                <div className="relative">
                  <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <FormattedMoneyInput
                    value={amount}
                    onValueChange={setAmount}
                    placeholder={`Máx ${formatMoney(remaining)}`}
                    autoFocus
                    required
                    className="w-full bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white font-bold focus:outline-none focus:border-emerald-700"
                  />
                </div>
                {amount > remaining && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
                    Se aplicará hasta el saldo pendiente ({formatMoney(remaining, true)}).
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Método de Pago
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-emerald-700 cursor-pointer"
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
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nota / Referencia del pago (Opcional)
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Ej: Entregó $25 USD a tasa 4.000 / Comprobante #4821"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting || amount <= 0}
                  className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-xs disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {submitting ? 'Guardando...' : 'Registrar Abono'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
};
