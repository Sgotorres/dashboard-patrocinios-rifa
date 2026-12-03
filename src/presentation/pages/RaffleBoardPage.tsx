import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Download,
  Grid3X3,
  Trophy,
  MessageCircle,
  Phone,
  CheckCircle2,
  AlertTriangle,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Merchant } from '../../domain/models/Merchant';
import {
  ALL_BOARD_NUMBERS,
  MAX_RAFFLE_TICKETS,
  formatTicketNumber,
  getOccupiedTicketMap,
} from '../../core/utils/ticketNumbers';
import { formatMoney } from '../../core/utils/currencyFormatter';
import {
  buildWhatsAppUrl,
  buildWinnerNotificationMessage,
} from '../../core/utils/whatsappUtils';
import { useMerchantsStore } from '../stores/useMerchantsStore';
import { useModalStore } from '../stores/useModalStore';
import { useTicketStats } from '../hooks/useTicketStats';

export const RaffleBoardPage: React.FC = () => {
  const merchants = useMerchantsStore((s) => s.merchants);
  const openDetail = useModalStore((s) => s.openDetail);
  const openAddTicket = useModalStore((s) => s.openAddTicket);
  const { stats, updateCampaign } = useTicketStats();

  const exportRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [hoveredNum, setHoveredNum] = useState<number | null>(null);
  const [boardDate] = useState(() => new Date().toLocaleDateString('es-CO'));
  const [winnerQueryInput, setWinnerQueryInput] = useState<string>('');
  const [savingWinner, setSavingWinner] = useState(false);

  const occupiedMap = useMemo(() => getOccupiedTicketMap(merchants), [merchants]);

  const counts = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let unpaid = 0;
    for (const m of occupiedMap.values()) {
      if (m.paymentStatus === 'paid') paid += 1;
      else if (m.paymentStatus === 'pending') pending += 1;
      else unpaid += 1;
    }
    const sold = occupiedMap.size;
    const available = MAX_RAFFLE_TICKETS - sold;
    return { paid, pending, unpaid, sold, available };
  }, [occupiedMap]);

  const officialWinningNumber =
    stats?.winningNumber !== undefined && stats?.winningNumber !== null
      ? stats.winningNumber
      : null;

  const queriedNumber: number | null = useMemo(() => {
    const trimmed = winnerQueryInput.trim();
    if (trimmed !== '') {
      if (!/^\d{1,2}$/.test(trimmed)) return null;
      const parsed = parseInt(trimmed, 10);
      return parsed >= 0 && parsed < MAX_RAFFLE_TICKETS ? parsed : null;
    }
    return officialWinningNumber;
  }, [winnerQueryInput, officialWinningNumber]);

  const winnerOwner: Merchant | undefined =
    queriedNumber !== null ? occupiedMap.get(queriedNumber) : undefined;
  const winnerRemaining = winnerOwner
    ? Math.max(0, winnerOwner.totalFee - winnerOwner.amountPaid)
    : 0;
  const winnerWaUrl =
    winnerOwner && queriedNumber !== null
      ? buildWhatsAppUrl(
          winnerOwner.phone,
          buildWinnerNotificationMessage(winnerOwner, queriedNumber, stats?.campaignName)
        )
      : '';

  const hoveredOwner: Merchant | undefined =
    hoveredNum !== null ? occupiedMap.get(hoveredNum) : undefined;

  const statusLabel = (m: Merchant) => {
    if (m.paymentStatus === 'paid') return 'Pagado';
    if (m.paymentStatus === 'pending') return 'Con abono';
    return 'Pendiente';
  };

  const handleSaveOfficialWinner = async () => {
    if (queriedNumber === null) return;
    setSavingWinner(true);
    try {
      await updateCampaign({ winningNumber: queriedNumber });
      toast.success(`Número ${formatTicketNumber(queriedNumber)} fijado como ganador oficial`);
    } catch {
      toast.error('No se pudo guardar el número ganador');
    } finally {
      setSavingWinner(false);
    }
  };

  const handleClearOfficialWinner = async () => {
    setSavingWinner(true);
    try {
      await updateCampaign({ winningNumber: null });
      setWinnerQueryInput('');
      toast.success('Número ganador oficial limpiado');
    } catch {
      toast.error('No se pudo limpiar el número ganador');
    } finally {
      setSavingWinner(false);
    }
  };

  const handleDownloadBoardImage = async () => {
    if (!exportRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      link.download = `tablero-estados-00-99-${dateStr}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Tablero promocional listo para compartir en Estados de WhatsApp');
    } catch {
      toast.error('No se pudo generar la imagen del tablero');
    } finally {
      setDownloading(false);
    }
  };

  const campaignTitle = stats?.campaignName || 'Control de Patrocinios & Rifa';

  return (
    <div className="space-y-5">
      {/* Barra de resumen y descarga */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
            <Grid3X3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              Tablero de Números (00–99)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              <strong className="text-slate-900 dark:text-white">{counts.sold} vendidos</strong> /{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {counts.available} disponibles
              </strong>{' '}
              de {MAX_RAFFLE_TICKETS}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Leyenda de estados */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
              Disponible ({counts.available})
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              Pagado ({counts.paid})
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Con abono ({counts.pending})
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-2 h-2 rounded-full bg-rose-600" />
              Pendiente ({counts.unpaid})
            </span>
          </div>

          <button
            type="button"
            onClick={handleDownloadBoardImage}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'Generando imagen...' : 'Descargar tablero para estados'}</span>
          </button>
        </div>
      </div>

      {/* Herramienta: Consultar Ganador / Cierre de Rifa */}
      <div className="bg-white dark:bg-slate-900 border border-amber-300/80 dark:border-amber-800/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Consultar ganador / Cierre de rifa
                </h3>
                {officialWinningNumber !== null && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[11px] font-black tabular-nums">
                    Ganador oficial: {formatTicketNumber(officialWinningNumber)}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ingresa o selecciona el número premiado (00–99) para verificar solvencia y notificar
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                placeholder="N.º (00–99)"
                aria-label="Número premiado 00 a 99"
                value={winnerQueryInput}
                onChange={(e) => setWinnerQueryInput(e.target.value.replace(/\D/g, '').slice(0, 2))}
                className="w-32 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs font-extrabold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:border-amber-500"
              />
            </div>

            <select
              aria-label="Seleccionar número premiado"
              value={queriedNumber !== null ? String(queriedNumber) : ''}
              onChange={(e) => setWinnerQueryInput(e.target.value ? formatTicketNumber(Number(e.target.value)) : '')}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer focus:outline-none focus:border-amber-500 tabular-nums"
            >
              <option value="">Elegir de lista...</option>
              {ALL_BOARD_NUMBERS.map((n) => (
                <option key={n} value={String(n)}>
                  {formatTicketNumber(n)}{occupiedMap.has(n) ? ` — ${occupiedMap.get(n)!.name}` : ' (Libre)'}
                </option>
              ))}
            </select>

            {officialWinningNumber !== null && (
              <button
                type="button"
                onClick={handleClearOfficialWinner}
                disabled={savingWinner}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
                title="Quitar ganador oficial"
              >
                <X className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>

        {/* Resultado en grande */}
        {queriedNumber !== null && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-400 text-amber-950 font-black text-2xl flex items-center justify-center shrink-0 shadow-xs tabular-nums">
                {formatTicketNumber(queriedNumber)}
              </div>

              {winnerOwner ? (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openDetail(winnerOwner)}
                      className="text-lg sm:text-xl font-black text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 text-left cursor-pointer transition-colors"
                    >
                      {winnerOwner.name}
                    </button>

                    {winnerRemaining <= 0 ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-black">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>SOLVENTE (Pagado)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700 text-xs font-black tabular-nums">
                        <AlertTriangle className="w-4 h-4" />
                        <span>
                          CON DEUDA PENDIENTE (Falta {formatMoney(winnerRemaining, true)})
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Phone className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      <span>{winnerOwner.phone}</span>
                    </span>
                    {winnerOwner.address && (
                      <>
                        <span>&bull;</span>
                        <span>{winnerOwner.address}</span>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-base sm:text-lg font-extrabold text-slate-700 dark:text-slate-200">
                    Número libre / Sin asignar
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Este número aún no pertenece a ningún patrocinador registrado.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {officialWinningNumber !== queriedNumber && (
                <button
                  type="button"
                  onClick={handleSaveOfficialWinner}
                  disabled={savingWinner}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{savingWinner ? 'Guardando...' : 'Fijar como ganador oficial'}</span>
                </button>
              )}

              {winnerOwner && winnerWaUrl && (
                <a
                  href={winnerWaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Notificar ganador por WhatsApp</span>
                </a>
              )}

              {!winnerOwner && (
                <button
                  type="button"
                  onClick={() => openAddTicket(true, queriedNumber)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs cursor-pointer transition-colors"
                >
                  <span>Asignar número {formatTicketNumber(queriedNumber)}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tablero interactivo 00–99 */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {ALL_BOARD_NUMBERS.map((num) => {
            const owner = occupiedMap.get(num);
            const label = formatTicketNumber(num);
            const isOfficialWinner = officialWinningNumber === num;

            let styleClass =
              'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40';
            let tooltip = `Número ${label} — Disponible (clic para asignar)`;

            if (owner) {
              const remaining = Math.max(0, owner.totalFee - owner.amountPaid);
              tooltip = `Número ${label} — ${owner.name} • ${statusLabel(owner)}${
                remaining > 0
                  ? ` (Saldo: ${formatMoney(remaining, true)})`
                  : ''
              }`;

              if (owner.paymentStatus === 'paid') {
                styleClass =
                  'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950';
              } else if (owner.paymentStatus === 'pending') {
                styleClass =
                  'bg-amber-50 dark:bg-amber-950/50 border-amber-400/70 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950';
              } else {
                styleClass =
                  'bg-rose-50 dark:bg-rose-950/50 border-rose-500/70 text-rose-800 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950';
              }
            }

            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  if (owner) openDetail(owner);
                  else openAddTicket(true, num);
                }}
                onMouseEnter={() => setHoveredNum(num)}
                onMouseLeave={() => setHoveredNum(null)}
                title={tooltip}
                className={`relative h-14 sm:h-16 rounded-xl border p-1.5 flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${styleClass} ${
                  isOfficialWinner ? 'ring-2 ring-amber-400 ring-offset-2 dark:ring-offset-slate-900' : ''
                }`}
              >
                {isOfficialWinner && (
                  <Trophy className="w-3 h-3 text-amber-500 absolute top-1 right-1" />
                )}
                <span className="text-sm sm:text-base font-extrabold tabular-nums leading-none">
                  {label}
                </span>
                <span className="text-[10px] font-semibold truncate max-w-full mt-1 opacity-85">
                  {owner ? owner.name : 'Libre'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Inspector en vivo al pasar cursor */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          {hoveredNum !== null ? (
            hoveredOwner ? (
              <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200">
                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-extrabold tabular-nums">
                  {formatTicketNumber(hoveredNum)}
                </span>
                <span className="font-bold">{hoveredOwner.name}</span>
                <span>•</span>
                <span className="font-semibold">{statusLabel(hoveredOwner)}</span>
                {hoveredOwner.totalFee - hoveredOwner.amountPaid > 0 && (
                  <span className="text-rose-600 dark:text-rose-400 font-bold tabular-nums">
                    Saldo:{' '}
                    {formatMoney(
                      Math.max(0, hoveredOwner.totalFee - hoveredOwner.amountPaid),
                      true
                    )}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                Número {formatTicketNumber(hoveredNum)} disponible — Haz clic para asignarlo a un
                patrocinador.
              </span>
            )
          ) : (
            <span>
              Haz clic en un número ocupado para abrir su ficha o en un número libre para
              asignarlo.
            </span>
          )}
        </div>
      </div>

      {/* Tarjeta promocional limpia para Estados de WhatsApp: SOLO Disponibles vs Ocupados, sin datos privados */}
      <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden="true">
        <div
          ref={exportRef}
          style={{ width: 760 }}
          className="bg-white text-slate-900 p-7 border border-slate-200"
        >
          <div className="flex items-start justify-between border-b border-slate-200 pb-4 mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Números Disponibles (00–99)
              </p>
              <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{campaignTitle}</h2>
              <p className="text-sm font-bold text-slate-700 mt-1 tabular-nums">
                <span className="text-emerald-700">{counts.available} libres</span> &bull;{' '}
                <span>{counts.sold} ocupados</span> de {MAX_RAFFLE_TICKETS}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-400" />
                Disponible ({counts.available})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-700" />
                Ocupado ({counts.sold})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-10 gap-2">
            {ALL_BOARD_NUMBERS.map((num) => {
              const isOccupied = occupiedMap.has(num);
              const label = formatTicketNumber(num);

              const cellStyle = isOccupied
                ? 'bg-emerald-700 border-emerald-800 text-white'
                : 'bg-slate-50 border-slate-300 text-slate-900';

              return (
                <div
                  key={num}
                  className={`h-11 rounded-lg border flex flex-col items-center justify-center ${cellStyle}`}
                >
                  <span className="text-sm font-extrabold tabular-nums leading-none">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>Números disponibles en claro &bull; ¡Aparta el tuyo!</span>
            <span className="tabular-nums">Actualizado: {boardDate}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
