import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import { LogoFetcherInput } from './LogoFetcherInput';
import { TicketPricingFields } from './TicketPricingFields';
import { PaymentStatusSelector } from './PaymentStatusSelector';
import { TicketNumberPicker } from './TicketNumberPicker';
import { PaymentReceiptCard } from '../common/PaymentReceiptCard';
import { FormattedMoneyInput } from '../common/FormattedMoneyInput';
import {
  PAYMENT_METHODS,
  type CreateMerchantDTO,
  type Merchant,
  type PaymentMethod,
  type PaymentStatus,
} from '../../../domain/models/Merchant';
import {
  getAvailableTicketNumbers,
  MAX_RAFFLE_TICKETS,
  trimTicketSelectionToLimit,
} from '../../../core/utils/ticketNumbers';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import {
  Store,
  PlusCircle,
  ChevronDown,
  ChevronUp,
  MapPin,
  Image as ImageIcon,
  CheckCircle2,
  FileText,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultTicketPrice: number;
  campaignName?: string;
  existingMerchants: Merchant[];
  preselectedNumber?: number | null;
  onRegisterNewMerchant: (dto: CreateMerchantDTO) => Promise<Merchant>;
  onAddTicketsToExisting: (
    id: string,
    ticketsCount: number,
    newTicketNumbers: number[]
  ) => Promise<Merchant>;
  onAddPaymentToExisting?: (
    id: string,
    amount: number,
    note?: string,
    method?: PaymentMethod
  ) => Promise<Merchant>;
}

export const AddTicketModal: React.FC<Props> = ({
  isOpen,
  onClose,
  defaultTicketPrice,
  campaignName,
  existingMerchants,
  preselectedNumber = null,
  onRegisterNewMerchant,
  onAddTicketsToExisting,
  onAddPaymentToExisting,
}) => {
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [socialUrl, setSocialUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [ticketsCount, setTicketsCount] = useState('1');
  const [ticketPrice, setTicketPrice] = useState<number>(defaultTicketPrice || 50000);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [initialAbono, setInitialAbono] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Efectivo');
  const [paymentNote, setPaymentNote] = useState('');
  const [existingPayAmount, setExistingPayAmount] = useState<number>(0);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdReceipt, setCreatedReceipt] = useState<{
    merchant: Merchant;
    paymentAmount?: number;
    paymentMethod?: PaymentMethod;
  } | null>(null);

  const availablePool = useMemo(
    () => getAvailableTicketNumbers(existingMerchants),
    [existingMerchants]
  );
  const maxAvailable = Math.max(1, Math.min(MAX_RAFFLE_TICKETS, availablePool.length));

  // Sincronizar número preseleccionado cuando se abre desde el tablero 00–99
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setCreatedReceipt(null);
      if (preselectedNumber !== null && availablePool.includes(preselectedNumber)) {
        setMode('new');
        setTicketsCount('1');
        setSelectedNumbers([preselectedNumber]);
      } else {
        setSelectedNumbers([]);
      }
      setTicketPrice(defaultTicketPrice || 50000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preselectedNumber]);

  const parsedTickets = Math.max(
    1,
    Math.min(maxAvailable, parseInt(ticketsCount, 10) || 1)
  );
  const totalAmount = parsedTickets * Math.max(0, ticketPrice);

  const selectedExistingMerchant = useMemo(
    () => existingMerchants.find((m) => m.id === selectedMerchantId),
    [existingMerchants, selectedMerchantId]
  );

  const handleTicketsChange = (rawVal: string) => {
    setTicketsCount(rawVal);
    setErrorMsg(null);
    const parsed = parseInt(rawVal, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      const nextCount = Math.min(maxAvailable, parsed);
      setSelectedNumbers((prev) => trimTicketSelectionToLimit(prev, nextCount));
    }
  };

  const handleStatusChange = (status: PaymentStatus) => {
    setPaymentStatus(status);
    setErrorMsg(null);
    if (status === 'paid') setInitialAbono(totalAmount);
    else if (status === 'unpaid') setInitialAbono(0);
  };

  const resetForm = () => {
    setName('');
    setAddress('');
    setPhone('');
    setSocialUrl('');
    setLogoUrl('');
    setTicketsCount('1');
    setSelectedNumbers([]);
    setTicketPrice(defaultTicketPrice || 50000);
    setPaymentStatus('unpaid');
    setInitialAbono(0);
    setPaymentMethod('Efectivo');
    setPaymentNote('');
    setExistingPayAmount(0);
    setShowOptionalDetails(false);
    setErrorMsg(null);
  };

  const handleClose = () => {
    setCreatedReceipt(null);
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (availablePool.length === 0) {
      setErrorMsg('No hay espacios disponibles en el tablero (00–99).');
      return;
    }

    if (selectedNumbers.length !== parsedTickets) {
      setErrorMsg(
        `Debes seleccionar exactamente ${parsedTickets} número(s) en la grilla 00–99 (o presiona "Elegir al azar").`
      );
      return;
    }

    if (mode === 'new' && paymentStatus === 'pending') {
      if (!(initialAbono > 0 && initialAbono < totalAmount)) {
        setErrorMsg(
          'En estado "Con abono", el monto abonado debe ser mayor a 0 y menor que el total.'
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'new') {
        const abonoVal =
          paymentStatus === 'paid'
            ? totalAmount
            : paymentStatus === 'pending'
            ? initialAbono
            : 0;

        const created = await onRegisterNewMerchant({
          name: name.trim(),
          address: address.trim(),
          phone: phone.trim(),
          socialUrl: socialUrl.trim(),
          logoUrl: logoUrl.trim(),
          currency: 'COP',
          ticketsCount: parsedTickets,
          ticketNumbers: selectedNumbers,
          ticketPrice,
          totalFee: totalAmount,
          amountPaid: abonoVal,
          paymentStatus,
          initialMethod: paymentMethod,
          initialNote: paymentNote.trim() || undefined,
          logoReceived: Boolean(logoUrl.trim()),
        });

        const methodUsed = paymentMethod;
        resetForm();
        setCreatedReceipt({
          merchant: created,
          paymentAmount: created.amountPaid > 0 ? created.amountPaid : undefined,
          paymentMethod: created.amountPaid > 0 ? methodUsed : undefined,
        });
      } else {
        if (!selectedMerchantId) return;
        let updated = await onAddTicketsToExisting(selectedMerchantId, parsedTickets, selectedNumbers);

        const payAmount = Math.round(existingPayAmount);
        const methodUsed = paymentMethod;
        if (payAmount > 0 && onAddPaymentToExisting) {
          updated = await onAddPaymentToExisting(
            selectedMerchantId,
            payAmount,
            paymentNote.trim() || 'Pago al agregar espacios',
            methodUsed
          );
        }

        resetForm();
        if (payAmount > 0) {
          setCreatedReceipt({
            merchant: updated,
            paymentAmount: payAmount,
            paymentMethod: methodUsed,
          });
        } else {
          handleClose();
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo completar el registro');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={createdReceipt ? 'Patrocinio Registrado' : 'Nuevo Patrocinio'}
      subtitle={
        createdReceipt
          ? 'Comprobante digital en COP listo para descargar, copiar o enviar'
          : 'Asignación de espacios (00–99) y registro de pago en COP'
      }
      maxWidth="lg"
    >
      {createdReceipt ? (
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2.5 text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span className="font-semibold">
              {createdReceipt.paymentAmount
                ? 'El patrocinio y su pago quedaron guardados correctamente.'
                : 'El patrocinio y sus números apartados quedaron guardados correctamente.'}
            </span>
          </div>

          <PaymentReceiptCard
            merchant={createdReceipt.merchant}
            campaignName={campaignName}
            paymentAmount={createdReceipt.paymentAmount}
            paymentMethod={createdReceipt.paymentMethod}
          />

          <button
            type="button"
            onClick={handleClose}
            className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      ) : (
        <>
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('new');
                setErrorMsg(null);
              }}
              className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'new'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Nuevo Patrocinador</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('existing');
                setErrorMsg(null);
              }}
              disabled={existingMerchants.length === 0}
              className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${
                mode === 'existing'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Patrocinador Existente ({existingMerchants.length})
              </span>
            </button>
          </div>

          {availablePool.length === 0 && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold">
              Los 100 números del tablero (00–99) ya están ocupados. Libera o edita algún
              patrocinador para asignar nuevos espacios.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {mode === 'new' ? (
              <>
                {/* Campos Principales */}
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
                      placeholder="Ej: Panadería La Esperanza"
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:border-emerald-700"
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
                      placeholder="Ej: +57 310 1234567"
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-semibold focus:outline-none focus:border-emerald-700"
                    />
                  </div>
                </div>

                {/* Detalles Opcionales */}
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowOptionalDetails(!showOptionalDetails)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-slate-600 dark:text-slate-400 font-semibold transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      <span>Datos Opcionales (Logo, Dirección, Red Social)</span>
                    </div>
                    {showOptionalDetails ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {showOptionalDetails && (
                    <div className="p-3 bg-white dark:bg-slate-900/60 space-y-3 border-t border-slate-200 dark:border-slate-800">
                      <LogoFetcherInput
                        businessName={name}
                        logoUrl={logoUrl}
                        socialUrl={socialUrl}
                        onLogoChange={setLogoUrl}
                        onSocialChange={setSocialUrl}
                      />

                      <div>
                        <label className="font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>Dirección (Opcional)</span>
                        </label>
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ej: Carrera 5 #14-20, Centro"
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-700"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Seleccionar Patrocinador Registrado
                </label>
                <select
                  required
                  value={selectedMerchantId}
                  onChange={(e) => {
                    setSelectedMerchantId(e.target.value);
                    const found = existingMerchants.find((m) => m.id === e.target.value);
                    if (found) {
                      setTicketPrice(found.ticketPrice);
                    }
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-700 font-semibold"
                >
                  <option value="">-- Elige un patrocinador --</option>
                  {existingMerchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.ticketsCount} espacios)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <TicketPricingFields
              ticketsCount={ticketsCount}
              ticketPrice={ticketPrice}
              totalAmount={totalAmount}
              maxTickets={maxAvailable}
              onTicketsChange={handleTicketsChange}
              onPriceChange={setTicketPrice}
            />

            {/* Grilla interactiva de los 100 números (00–99) */}
            <TicketNumberPicker
              selectedNumbers={selectedNumbers}
              targetCount={parsedTickets}
              merchants={existingMerchants}
              lockedNumbers={mode === 'existing' ? selectedExistingMerchant?.ticketNumbers || [] : []}
              onChange={(nums) => {
                setSelectedNumbers(nums);
                setErrorMsg(null);
              }}
              onTargetCountChange={(nextCount) => setTicketsCount(String(nextCount))}
            />

            {mode === 'new' ? (
              <PaymentStatusSelector
                status={paymentStatus}
                onChange={handleStatusChange}
                initialAbono={initialAbono}
                onAbonoChange={setInitialAbono}
                paymentMethod={paymentMethod}
                onPaymentMethodChange={setPaymentMethod}
                paymentNote={paymentNote}
                onPaymentNoteChange={setPaymentNote}
                totalAmount={totalAmount}
              />
            ) : (
              onAddPaymentToExisting && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      Abono por estos espacios (Opcional)
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      Valor adicional: {formatMoney(totalAmount, true)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Monto abonado hoy (COP)
                      </label>
                      <FormattedMoneyInput
                        value={existingPayAmount}
                        onValueChange={setExistingPayAmount}
                        placeholder="0 (dejar en blanco si queda pendiente)"
                        className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Método de pago
                      </label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-emerald-700 cursor-pointer"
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
                        placeholder="Ej: Entregó $25 USD a tasa 4.000 / Comprobante #4821"
                        className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-700"
                      />
                    </div>
                  </div>
                </div>
              )
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                {errorMsg}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={
                  submitting ||
                  availablePool.length === 0 ||
                  (mode === 'existing' && !selectedMerchantId)
                }
                className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs disabled:opacity-40 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Guardando...'
                  : mode === 'new'
                  ? 'Guardar Patrocinio'
                  : 'Agregar Espacios'}
              </button>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
};
