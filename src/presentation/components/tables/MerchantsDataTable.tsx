import React from 'react';
import type { Merchant } from '../../../domain/models/Merchant';
import { LogoAvatar } from '../common/LogoAvatar';
import { StatusCell } from '../common/StatusCell';
import {
  MapPin,
  Phone,
  MessageCircle,
  Ticket,
  DollarSign,
  CheckCircle,
  Plus,
  Store,
  AtSign,
  X,
  Image as ImageIcon,
  Megaphone,
} from 'lucide-react';
import { cleanSocialHandle } from '../../../core/utils/logoResolver';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import { formatTicketList, formatTicketNumber } from '../../../core/utils/ticketNumbers';
import { buildDebtReminderMessage, buildWhatsAppUrl } from '../../../core/utils/whatsappUtils';
import { useMerchantsStore } from '../../stores/useMerchantsStore';

interface Props {
  merchants: Merchant[];
  loading: boolean;
  campaignName?: string;
  onSelectMerchant: (merchant: Merchant) => void;
  onOpenAbono: (merchant: Merchant) => void;
  onMarkAsPaid: (id: string) => void;
  onOpenAddTicket: () => void;
  onDeleteMerchant?: (id: string, name: string) => void | Promise<void>;
  onToggleChecklist?: (id: string, field: 'logoReceived' | 'adActive') => void | Promise<void>;
}

export const MerchantsDataTable: React.FC<Props> = ({
  merchants,
  loading,
  campaignName,
  onSelectMerchant,
  onOpenAbono,
  onMarkAsPaid,
  onOpenAddTicket,
  onDeleteMerchant,
  onToggleChecklist,
}) => {
  const storeDeleteMerchant = useMerchantsStore((s) => s.deleteMerchant);
  const storeToggleChecklist = useMerchantsStore((s) => s.toggleMerchantChecklist);
  const handleToggle = onToggleChecklist ?? storeToggleChecklist;

  const handleDeleteClick = (e: React.MouseEvent, m: Merchant) => {
    e.stopPropagation();
    const confirmed = window.confirm(
      `¿Deseas eliminar a "${m.name}"?\nEsta acción eliminará su historial y liberará inmediatamente sus números asignados.`
    );
    if (!confirmed) return;

    if (onDeleteMerchant) {
      onDeleteMerchant(m.id, m.name);
    } else {
      storeDeleteMerchant(m.id);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-slate-400 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl">
        <p className="text-xs font-semibold animate-pulse">Cargando registros...</p>
      </div>
    );
  }

  if (merchants.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-dashed border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-10 text-center flex flex-col items-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 mb-3">
          <Store className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-[#0F172A] dark:text-white mb-1">
          No se encontraron patrocinadores
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mb-4">
          No hay registros coincidentes con los filtros actuales. Registra un nuevo patrocinio y
          asigna sus números del tablero 00–99.
        </p>
        <button
          type="button"
          onClick={onOpenAddTicket}
          className="text-xs font-bold px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer shadow-xs transition-colors flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Patrocinio</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
      {/* VISTA MÓVIL */}
      <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
        {merchants.map((m) => {
          const remaining = Math.max(0, m.totalFee - m.amountPaid);
          const waUrl =
            remaining > 0
              ? buildWhatsAppUrl(m.phone, buildDebtReminderMessage(m, campaignName))
              : '';
          const numbers = m.ticketNumbers || [];

          return (
            <div key={m.id} className="p-4 space-y-3">
              {/* Encabezado Comercio */}
              <div className="flex items-start justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectMerchant(m)}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                  <LogoAvatar
                    name={m.name}
                    logoUrl={m.logoUrl}
                    socialUrl={m.socialUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-bold text-sm text-[#0F172A] dark:text-white truncate">
                        {m.name}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{m.address || 'Sin dirección'}</span>
                    </div>
                  </div>
                </button>

                <div className="shrink-0 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-[11px] border border-[#E2E8F0] dark:border-slate-700 tabular-nums">
                    <Ticket className="w-3 h-3" />
                    <span>{m.ticketsCount}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteClick(e, m)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/60 transition-all cursor-pointer"
                    title={`Eliminar ${m.name}`}
                    aria-label={`Eliminar ${m.name}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Números 00–99 y Checklist operativo */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1">
                  {numbers.slice(0, 6).map((n) => (
                    <span
                      key={n}
                      className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 font-bold text-slate-700 dark:text-slate-300 tabular-nums"
                    >
                      {formatTicketNumber(n)}
                    </span>
                  ))}
                  {numbers.length > 6 && (
                    <span className="text-[10px] font-semibold text-slate-500 tabular-nums">
                      +{numbers.length - 6} más
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggle(m.id, 'logoReceived')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                      m.logoReceived
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>Logo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggle(m.id, 'adActive')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                      m.adActive
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Megaphone className="w-3 h-3" />
                    <span>Activa</span>
                  </button>
                </div>
              </div>

              {/* Casilla de Estado / Montos */}
              <StatusCell
                status={m.paymentStatus}
                amountPaid={m.amountPaid}
                totalFee={m.totalFee}
                onClick={() => onSelectMerchant(m)}
              />

              {/* Barra de Acciones Móviles */}
              <div className="flex items-center gap-2 pt-1">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>Cobrar WhatsApp</span>
                  </a>
                )}

                {m.paymentStatus !== 'paid' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenAbono(m)}
                      className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                    >
                      <DollarSign className="w-4 h-4" />
                      <span>+ Abono</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkAsPaid(m.id)}
                      className="py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                      title="Liquidar Total"
                    >
                      <CheckCircle className="w-4 h-4 text-emerald-700" />
                      <span className="hidden sm:inline">Liquidar</span>
                    </button>
                  </>
                ) : (
                  <div className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold text-xs border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    <span>Pagado</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* VISTA ESCRITORIO */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-[#E2E8F0] dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-3.5 px-4">Patrocinador</th>
              <th className="py-3.5 px-3">Espacios (00–99)</th>
              <th className="py-3.5 px-3 text-center">Publicidad</th>
              <th className="py-3.5 px-3">Total (COP)</th>
              <th className="py-3.5 px-3">Abonado</th>
              <th className="py-3.5 px-3">Saldo</th>
              <th className="py-3.5 px-4 min-w-[165px]">Estado</th>
              <th className="py-3.5 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {merchants.map((m) => {
              const remaining = Math.max(0, m.totalFee - m.amountPaid);
              const waUrl =
                remaining > 0
                  ? buildWhatsAppUrl(m.phone, buildDebtReminderMessage(m, campaignName))
                  : '';
              const numbers = m.ticketNumbers || [];
              const fullNumbersLabel = numbers.length > 0 ? formatTicketList(numbers) : 'Sin asignar';

              return (
                <tr
                  key={m.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                >
                  {/* Patrocinador */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <LogoAvatar
                        name={m.name}
                        logoUrl={m.logoUrl}
                        socialUrl={m.socialUrl}
                        size="md"
                      />
                      <div className="min-w-0 max-w-[200px]">
                        <button
                          type="button"
                          onClick={() => onSelectMerchant(m)}
                          className="font-bold text-[#0F172A] dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 truncate text-left block cursor-pointer transition-colors"
                        >
                          {m.name}
                        </button>
                        {m.address && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{m.address}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{m.phone}</span>
                        </div>
                        {m.socialUrl &&
                          (() => {
                            const cleaned = cleanSocialHandle(m.socialUrl);
                            return (
                              <div className="mt-0.5">
                                <a
                                  href={cleaned.fullUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                                  title={`Abrir perfil: ${cleaned.fullUrl}`}
                                >
                                  <AtSign className="w-3 h-3 shrink-0" />
                                  <span className="truncate max-w-[140px]">
                                    {cleaned.handle ? `@${cleaned.handle}` : 'Perfil'}
                                  </span>
                                </a>
                              </div>
                            );
                          })()}
                      </div>
                    </div>
                  </td>

                  {/* Espacios y Números 00–99 */}
                  <td className="py-3.5 px-3" title={fullNumbersLabel}>
                    <div className="flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border border-[#E2E8F0] dark:border-slate-700 tabular-nums">
                        <Ticket className="w-3 h-3" />
                        <span>{m.ticketsCount}</span>
                      </span>
                      {numbers.length > 0 && (
                        <div className="flex flex-wrap gap-1 max-w-[145px]">
                          {numbers.slice(0, 4).map((n) => (
                            <span
                              key={n}
                              className="px-1 py-0.2 rounded bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums"
                            >
                              {formatTicketNumber(n)}
                            </span>
                          ))}
                          {numbers.length > 4 && (
                            <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                              +{numbers.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Checklist Operativo de Publicidad */}
                  <td className="py-3.5 px-3">
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggle(m.id, 'logoReceived');
                        }}
                        aria-pressed={m.logoReceived}
                        className={`w-28 px-2 py-1 rounded-lg border text-[10px] font-semibold flex items-center justify-between gap-1 cursor-pointer transition-colors ${
                          m.logoReceived
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50'
                        }`}
                        title="Marcar si ya se recibió el logotipo del patrocinador"
                      >
                        <span className="inline-flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" />
                          <span>Logo recibido</span>
                        </span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            m.logoReceived ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggle(m.id, 'adActive');
                        }}
                        aria-pressed={m.adActive}
                        className={`w-28 px-2 py-1 rounded-lg border text-[10px] font-semibold flex items-center justify-between gap-1 cursor-pointer transition-colors ${
                          m.adActive
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-50'
                        }`}
                        title="Marcar si la publicidad ya está activa"
                      >
                        <span className="inline-flex items-center gap-1">
                          <Megaphone className="w-3 h-3" />
                          <span>Publicidad activa</span>
                        </span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            m.adActive ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-600'
                          }`}
                        />
                      </button>
                    </div>
                  </td>

                  {/* Total Cuota */}
                  <td className="py-3.5 px-3 font-bold text-[#0F172A] dark:text-white whitespace-nowrap tabular-nums">
                    {formatMoney(m.totalFee)}
                  </td>

                  {/* Abonado */}
                  <td className="py-3.5 px-3 font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap tabular-nums">
                    {formatMoney(m.amountPaid)}
                  </td>

                  {/* Saldo Deuda */}
                  <td className="py-3.5 px-3 font-bold whitespace-nowrap tabular-nums">
                    <span className={remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}>
                      {formatMoney(remaining)}
                    </span>
                  </td>

                  {/* Estado */}
                  <td className="py-3.5 px-4">
                    <StatusCell
                      status={m.paymentStatus}
                      amountPaid={m.amountPaid}
                      totalFee={m.totalFee}
                      onClick={() => onSelectMerchant(m)}
                    />
                  </td>

                  {/* Acciones */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          title="Enviar recordatorio de cobro por WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Recordar cobro</span>
                        </a>
                      )}

                      {m.paymentStatus !== 'paid' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenAbono(m)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-xs cursor-pointer flex items-center gap-1 transition-all active:scale-95 whitespace-nowrap"
                            title="Registrar abono"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>+ Abono</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onMarkAsPaid(m.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-700/10 hover:bg-emerald-700 text-emerald-800 hover:text-white dark:text-emerald-400 dark:hover:text-white font-bold text-xs border border-emerald-700/30 transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap"
                            title="Liquidar saldo total"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Liquidar</span>
                          </button>
                        </>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold text-[11px] border border-emerald-200 dark:border-emerald-800/60 inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-600" />
                          <span>Al día</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => handleDeleteClick(e, m)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900/60 transition-all cursor-pointer"
                        title={`Eliminar patrocinador: ${m.name}`}
                        aria-label={`Eliminar ${m.name}`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
