import React, { useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import { LogoFetcherInput } from './LogoFetcherInput';
import { TicketNumberPicker } from './TicketNumberPicker';
import { FormattedMoneyInput } from '../common/FormattedMoneyInput';
import {
  PAYMENT_METHODS,
  type Merchant,
  type PaymentMethod,
  type UpdateMerchantDTO,
} from '../../../domain/models/Merchant';
import {
  getAvailableTicketNumbers,
  MAX_RAFFLE_TICKETS,
  trimTicketSelectionToLimit,
} from '../../../core/utils/ticketNumbers';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import { FileText } from 'lucide-react';

interface Props {
  isOpen: boolean;
  initialData: Merchant | null;
  existingMerchants: Merchant[];
  onClose: () => void;
  onSubmit: (id: string, data: UpdateMerchantDTO) => Promise<void>;
  onAddPayment?: (
    id: string,
    amount: number,
    note?: string,
    method?: PaymentMethod
  ) => Promise<Merchant>;
}

interface FormContentProps {
  initialData: Merchant;
  existingMerchants: Merchant[];
  onClose: () => void;
  onSubmit: (id: string, data: UpdateMerchantDTO) => Promise<void>;
  onAddPayment?: (
    id: string,
    amount: number,
    note?: string,
    method?: PaymentMethod
  ) => Promise<Merchant>;
}

const MerchantFormContent: React.FC<FormContentProps> = ({
  initialData,
  existingMerchants,
  onClose,
  onSubmit,
  onAddPayment,
}) => {
  const [name, setName] = useState(initialData.name);
  const [address, setAddress] = useState(initialData.address);
  const [phone, setPhone] = useState(initialData.phone);
  const [socialUrl, setSocialUrl] = useState(initialData.socialUrl || '');
  const [logoUrl, setLogoUrl] = useState(initialData.logoUrl || '');
  const [ticketsCount, setTicketsCount] = useState(String(initialData.ticketsCount));
  const [ticketNumbers, setTicketNumbers] = useState<number[]>(initialData.ticketNumbers || []);
  const [ticketPrice, setTicketPrice] = useState<number>(initialData.ticketPrice);
  const [logoReceived, setLogoReceived] = useState<boolean>(initialData.logoReceived);
  const [adActive, setAdActive] = useState<boolean>(initialData.adActive);
  const [extraAbono, setExtraAbono] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [paymentNote, setPaymentNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const availableExcludingSelf = useMemo(
    () => getAvailableTicketNumbers(existingMerchants, initialData.id),
    [existingMerchants, initialData.id]
  );

  const maxAllowed = Math.max(1, Math.min(MAX_RAFFLE_TICKETS, availableExcludingSelf.length));
  const parsedTickets = Math.max(1, Math.min(maxAllowed, parseInt(ticketsCount, 10) || 1));

  const handleTicketsChange = (val: string) => {
    setTicketsCount(val);
    setErrorMsg(null);
    const parsed = parseInt(val, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      const nextCount = Math.min(maxAllowed, parsed);
      setTicketNumbers((prev) => trimTicketSelectionToLimit(prev, nextCount));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (ticketNumbers.length !== parsedTickets) {
      setErrorMsg(
        `Debes tener exactamente ${parsedTickets} número(s) seleccionados en la grilla 00–99.`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(initialData.id, {
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        currency: 'COP',
        socialUrl: socialUrl.trim(),
        logoUrl: logoUrl.trim(),
        ticketsCount: parsedTickets,
        ticketNumbers,
        ticketPrice,
        totalFee: parsedTickets * ticketPrice,
        logoReceived,
        adActive,
      });

      if (extraAbono > 0 && onAddPayment) {
        await onAddPayment(
          initialData.id,
          extraAbono,
          paymentNote.trim() || undefined,
          paymentMethod
        );
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo actualizar el patrocinio');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs">
      <LogoFetcherInput
        businessName={name}
        logoUrl={logoUrl}
        socialUrl={socialUrl}
        onLogoChange={(url) => {
          setLogoUrl(url);
          if (url.trim()) setLogoReceived(true);
        }}
        onSocialChange={setSocialUrl}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Nombre del Comercio *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-700"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Teléfono / WhatsApp *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-700"
          />
        </div>
      </div>

      <div>
        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
          Dirección del Establecimiento
        </label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-700"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-[#E2E8F0] dark:border-slate-700">
        <div>
          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
            Cantidad de Espacios
          </label>
          <input
            type="number"
            min="1"
            max={maxAllowed}
            value={ticketsCount}
            onChange={(e) => handleTicketsChange(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white tabular-nums"
          />
        </div>
        <div>
          <label className="block text-slate-600 dark:text-slate-400 mb-1 font-semibold">
            Precio por Espacio (COP)
          </label>
          <FormattedMoneyInput
            value={ticketPrice}
            onValueChange={setTicketPrice}
            className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white"
          />
        </div>
        <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 flex flex-col justify-center">
          <span className="text-[10px] text-slate-500">Total Pautado (COP)</span>
          <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatMoney(parsedTickets * ticketPrice)}
          </span>
        </div>
      </div>

      {/* Selector de números 00–99 permitiendo liberar o reasignar */}
      <TicketNumberPicker
        selectedNumbers={ticketNumbers}
        targetCount={parsedTickets}
        merchants={existingMerchants}
        excludeMerchantId={initialData.id}
        onChange={(nums) => {
          setTicketNumbers(nums);
          setErrorMsg(null);
        }}
        onTargetCountChange={(nextCount) => setTicketsCount(String(nextCount))}
      />

      {/* Registro opcional de abono adicional + Nota / Referencia */}
      {onAddPayment && (
        <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-[#E2E8F0] dark:border-slate-700 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              Registrar Abono y Nota / Referencia (Opcional)
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums">
              Abonado actual: {formatMoney(initialData.amountPaid)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Abono adicional (COP)
              </label>
              <FormattedMoneyInput
                value={extraAbono}
                onValueChange={setExtraAbono}
                placeholder="0 (opcional)"
                className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Método de pago
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold cursor-pointer"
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
            <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Nota / Referencia del pago (Opcional)
            </label>
            <div className="relative">
              <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                placeholder="Ej: Entregó $25 USD a tasa 4.000"
                className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Checklist operativo */}
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 cursor-pointer">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Logo recibido</span>
          <input
            type="checkbox"
            checked={logoReceived}
            onChange={(e) => setLogoReceived(e.target.checked)}
            className="w-4 h-4 accent-emerald-700 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 cursor-pointer">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Publicidad activa</span>
          <input
            type="checkbox"
            checked={adActive}
            onChange={(e) => setAdActive(e.target.checked)}
            className="w-4 h-4 accent-emerald-700 cursor-pointer"
          />
        </label>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold disabled:opacity-40 cursor-pointer shadow-xs"
        >
          {submitting ? 'Guardando...' : 'Actualizar Cambios'}
        </button>
      </div>
    </form>
  );
};

export const MerchantFormModal: React.FC<Props> = ({
  isOpen,
  initialData,
  existingMerchants,
  onClose,
  onSubmit,
  onAddPayment,
}) => {
  if (!isOpen || !initialData) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Patrocinador"
      subtitle={initialData.name}
      maxWidth="lg"
    >
      <MerchantFormContent
        key={initialData.id}
        initialData={initialData}
        existingMerchants={existingMerchants}
        onClose={onClose}
        onSubmit={onSubmit}
        onAddPayment={onAddPayment}
      />
    </Modal>
  );
};
