import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { LogoAvatar } from '../common/LogoAvatar';
import { PaymentReceiptCard } from '../common/PaymentReceiptCard';
import {
  PAYMENT_METHODS,
  type Merchant,
  type PaymentMethod,
} from '../../../domain/models/Merchant';
import {
  MapPin,
  Phone,
  MessageCircle,
  DollarSign,
  Ticket,
  Calendar,
  CheckCircle,
  Edit,
  Trash2,
  Globe,
  AtSign,
  PlusCircle,
  ExternalLink,
  Receipt,
  Image as ImageIcon,
  Megaphone,
} from 'lucide-react';
import { cleanSocialHandle } from '../../../core/utils/logoResolver';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import { formatTicketNumber, normalizeTicketNumbers } from '../../../core/utils/ticketNumbers';
import { buildDebtReminderMessage, buildWhatsAppUrl } from '../../../core/utils/whatsappUtils';

interface Props {
  merchant: Merchant | null;
  isOpen: boolean;
  campaignName?: string;
  onClose: () => void;
  onOpenAbono: (merchant: Merchant) => void;
  onMarkAsPaid: (id: string, method?: PaymentMethod) => Promise<Merchant> | void;
  onRemovePayment?: (merchantId: string, paymentId: string) => Promise<Merchant> | void;
  onToggleChecklist?: (id: string, field: 'logoReceived' | 'adActive') => Promise<void> | void;
  onEdit: (merchant: Merchant) => void;
  onDelete: (id: string) => void;
  onAddTicket: () => void;
}

export const MerchantDetailModal: React.FC<Props> = ({
  merchant,
  isOpen,
  campaignName,
  onClose,
  onOpenAbono,
  onMarkAsPaid,
  onRemovePayment,
  onToggleChecklist,
  onEdit,
  onDelete,
  onAddTicket,
}) => {
  const [showReceipt, setShowReceipt] = useState(false);
  const [liquidateMethod, setLiquidateMethod] = useState<PaymentMethod>('Efectivo');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingPaymentId, setRemovingPaymentId] = useState<string | null>(null);

  if (!merchant) return null;

  const remaining = Math.max(0, merchant.totalFee - merchant.amountPaid);
  const waCobroUrl =
    remaining > 0
      ? buildWhatsAppUrl(merchant.phone, buildDebtReminderMessage(merchant, campaignName))
      : '';
  const assignedNumbers = normalizeTicketNumbers(merchant.ticketNumbers || []);
  const latestPayment = merchant.paymentHistory?.[0];

  const statusConfigs = {
    paid: {
      label: 'Pagado',
      subtitle: 'Patrocinador al día',
      dotClass: 'bg-emerald-600',
      boxClass:
        'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
    },
    pending: {
      label: 'Con abono',
      subtitle: `Saldo pendiente: ${formatMoney(remaining, true)}`,
      dotClass: 'bg-amber-500',
      boxClass:
        'bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 border-amber-200 dark:border-amber-800',
    },
    unpaid: {
      label: 'Pendiente',
      subtitle: `Total por cobrar: ${formatMoney(merchant.totalFee, true)}`,
      dotClass: 'bg-rose-600',
      boxClass:
        'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-200 dark:border-rose-800',
    },
  }[merchant.paymentStatus];

  const handleClose = () => {
    setShowReceipt(false);
    setConfirmRemoveId(null);
    onClose();
  };

  const handleConfirmRemovePayment = async (paymentId: string) => {
    if (!onRemovePayment) return;
    setRemovingPaymentId(paymentId);
    try {
      await onRemovePayment(merchant.id, paymentId);
      setConfirmRemoveId(null);
    } finally {
      setRemovingPaymentId(null);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} maxWidth="lg">
      <div className="space-y-4 text-xs">
        {/* Header Profile */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <LogoAvatar
              name={merchant.name}
              logoUrl={merchant.logoUrl}
              socialUrl={merchant.socialUrl}
              size="lg"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-white leading-tight">
                  {merchant.name}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mt-1">
                <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                <span className="line-clamp-1">{merchant.address || 'Sin dirección'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                handleClose();
                onEdit(merchant);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Editar patrocinador"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `¿Eliminar a "${merchant.name}"? Sus números asignados quedarán libres inmediatamente.`
                  )
                ) {
                  onDelete(merchant.id);
                  handleClose();
                }
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Eliminar patrocinador"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Estado de cuenta */}
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between ${statusConfigs.boxClass}`}
        >
          <div>
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <span className={`w-2 h-2 rounded-full ${statusConfigs.dotClass}`} />
              <span>{statusConfigs.label}</span>
            </div>
            <div className="text-xs opacity-90 mt-0.5 tabular-nums">{statusConfigs.subtitle}</div>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-lg font-black">{formatMoney(merchant.amountPaid)}</div>
            <div className="text-[10px] opacity-80 font-semibold">
              de {formatMoney(merchant.totalFee)} total
            </div>
          </div>
        </div>

        {/* Contacto, WhatsApp y Checklist operativo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-[#E2E8F0] dark:border-slate-800">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 tabular-nums">
            <Phone className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span className="font-semibold">{merchant.phone}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {waCobroUrl && (
              <a
                href={waCobroUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shadow-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Recordar saldo</span>
              </a>
            )}
            {merchant.amountPaid > 0 && (
              <button
                type="button"
                onClick={() => setShowReceipt((v) => !v)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>{showReceipt ? 'Ocultar comprobante' : 'Comprobante'}</span>
              </button>
            )}
            {merchant.socialUrl &&
              (() => {
                const cleaned = cleanSocialHandle(merchant.socialUrl);
                return (
                  <a
                    href={cleaned.fullUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-100 text-xs font-semibold truncate"
                    title={`Abrir perfil: ${cleaned.fullUrl}`}
                  >
                    {cleaned.isInstagram ? (
                      <AtSign className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {cleaned.handle ? `@${cleaned.handle}` : 'Perfil'}
                    </span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                );
              })()}
          </div>
        </div>

        {/* Comprobante desplegable */}
        {showReceipt && (
          <PaymentReceiptCard
            merchant={merchant}
            campaignName={campaignName}
            paymentAmount={latestPayment?.amount}
            paymentMethod={latestPayment?.method}
            paymentDate={latestPayment?.date}
          />
        )}

        {/* Números Asignados 00–99 */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-[#E2E8F0] dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Números Asignados (00–99)</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500 tabular-nums">
              {merchant.ticketsCount} espacio(s)
            </span>
          </div>
          {assignedNumbers.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {assignedNumbers.map((n) => (
                <span
                  key={n}
                  className="px-2 py-1 rounded-lg bg-emerald-700 text-white font-bold text-xs tabular-nums"
                >
                  {formatTicketNumber(n)}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-[11px]">Sin números específicos asignados.</p>
          )}
        </div>

        {/* Checklist operativo de publicidad */}
        {onToggleChecklist && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleChecklist(merchant.id, 'logoReceived')}
              className={`p-2.5 rounded-xl border font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                merchant.logoReceived
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-slate-700'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4" />
                <span>Logo recibido</span>
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  merchant.logoReceived ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => onToggleChecklist(merchant.id, 'adActive')}
              className={`p-2.5 rounded-xl border font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                merchant.adActive
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-[#E2E8F0] dark:border-slate-700'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Megaphone className="w-4 h-4" />
                <span>Publicidad activa</span>
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  merchant.adActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              />
            </button>
          </div>
        )}

        {/* Resumen numérico */}
        <div className="grid grid-cols-3 gap-2 tabular-nums">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-[#E2E8F0] dark:border-slate-800 text-center">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Espacios</div>
            <div className="text-lg font-black text-[#0F172A] dark:text-white">
              {merchant.ticketsCount}
            </div>
            <div className="text-[10px] text-slate-400">
              {formatMoney(merchant.ticketPrice)} c/u
            </div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-[#E2E8F0] dark:border-slate-800 text-center">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Abonado</div>
            <div className="text-lg font-black text-emerald-700 dark:text-emerald-400">
              {formatMoney(merchant.amountPaid)}
            </div>
            <div className="text-[10px] text-slate-400">Total pagado</div>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-[#E2E8F0] dark:border-slate-800 text-center">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Saldo</div>
            <div
              className={`text-lg font-black ${
                remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'
              }`}
            >
              {formatMoney(remaining)}
            </div>
            <div className="text-[10px] text-slate-400">
              {remaining > 0 ? 'Pendiente' : 'Al día'}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {merchant.paymentStatus !== 'paid' && (
            <>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenAbono(merchant);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <DollarSign className="w-4 h-4" />
                <span>Registrar Abono</span>
              </button>
              <div className="flex items-center gap-1 flex-1">
                <select
                  value={liquidateMethod}
                  onChange={(e) => setLiquidateMethod(e.target.value as PaymentMethod)}
                  aria-label="Método de liquidación"
                  className="py-2 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] cursor-pointer"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await onMarkAsPaid(merchant.id, liquidateMethod);
                    setShowReceipt(true);
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Liquidar Total</span>
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              handleClose();
              onAddTicket();
            }}
            className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1 border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Añadir Espacios</span>
          </button>
        </div>

        {/* Historial de Abonos */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-[#0F172A] dark:text-white uppercase tracking-wider text-[11px] tabular-nums">
              Historial de Pagos ({merchant.paymentHistory.length})
            </span>
            <span className="text-[11px] text-slate-400">Más reciente primero</span>
          </div>

          {merchant.paymentHistory.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-center text-slate-400">
              No se han registrado pagos previos para este patrocinador.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {merchant.paymentHistory.map((p) => {
                const dateStr = new Date(p.date).toLocaleDateString('es-CO', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                const isConfirming = confirmRemoveId === p.id;
                const isRemoving = removingPaymentId === p.id;

                return (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {p.note || 'Abono a cuenta'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {p.method || 'Efectivo'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5 tabular-nums">
                          <Calendar className="w-3 h-3" />
                          <span>{dateStr}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="font-black text-emerald-700 dark:text-emerald-400 text-sm tabular-nums">
                          +{formatMoney(p.amount, true)}
                        </div>
                        {onRemovePayment && !isConfirming && (
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(p.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/60 transition-colors cursor-pointer"
                            title="Anular este abono"
                            aria-label={`Anular abono de ${formatMoney(p.amount)}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {onRemovePayment && isConfirming && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          ¿Anular este abono de {formatMoney(p.amount, true)}?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId(null)}
                            disabled={isRemoving}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmRemovePayment(p.id)}
                            disabled={isRemoving}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {isRemoving ? 'Anulando...' : 'Confirmar anulación'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
