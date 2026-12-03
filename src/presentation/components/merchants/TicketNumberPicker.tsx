import React, { useMemo, useState } from 'react';
import { Shuffle, RotateCcw } from 'lucide-react';
import type { Merchant } from '../../../domain/models/Merchant';
import {
  ALL_BOARD_NUMBERS,
  formatTicketNumber,
  getAvailableTicketNumbers,
  getOccupiedTicketMap,
  pickRandomTicketNumbers,
  toggleTicketSelectionWithSync,
} from '../../../core/utils/ticketNumbers';

interface Props {
  selectedNumbers: number[];
  targetCount: number;
  merchants: Merchant[];
  excludeMerchantId?: string;
  lockedNumbers?: number[];
  onChange: (nextNumbers: number[]) => void;
  onTargetCountChange?: (nextCount: number) => void;
}

export const TicketNumberPicker: React.FC<Props> = ({
  selectedNumbers,
  targetCount,
  merchants,
  excludeMerchantId,
  lockedNumbers = [],
  onChange,
  onTargetCountChange,
}) => {
  const [hoveredNum, setHoveredNum] = useState<number | null>(null);
  const [limitFeedback, setLimitFeedback] = useState<string | null>(null);

  const occupiedMap = useMemo(
    () => getOccupiedTicketMap(merchants, excludeMerchantId),
    [merchants, excludeMerchantId]
  );

  const lockedSet = useMemo(() => new Set(lockedNumbers), [lockedNumbers]);
  const selectedSet = useMemo(() => new Set(selectedNumbers), [selectedNumbers]);

  const availableNumbers = useMemo(() => {
    const baseAvailable = getAvailableTicketNumbers(merchants, excludeMerchantId);
    if (lockedSet.size === 0) return baseAvailable;
    return baseAvailable.filter((n) => !lockedSet.has(n));
  }, [merchants, excludeMerchantId, lockedSet]);

  const handleToggleNumber = (num: number) => {
    if (occupiedMap.has(num) || lockedSet.has(num)) return;

    if (!selectedSet.has(num) && selectedNumbers.length >= availableNumbers.length) {
      setLimitFeedback(
        `No quedan más números disponibles en el tablero (${availableNumbers.length} máximo).`
      );
      return;
    }

    const { nextNumbers, nextTargetCount } = toggleTicketSelectionWithSync(
      selectedNumbers,
      num,
      targetCount,
      availableNumbers.length
    );
    setLimitFeedback(null);
    if (nextTargetCount !== targetCount) {
      onTargetCountChange?.(nextTargetCount);
    }
    onChange(nextNumbers);
  };

  const handlePickRandom = () => {
    setLimitFeedback(null);
    const pool = availableNumbers;
    if (pool.length === 0) return;

    const alreadySelected = selectedNumbers.filter((n) => !occupiedMap.has(n) && !lockedSet.has(n));
    if (alreadySelected.length === targetCount) {
      // Re-sortear los targetCount desde el pool libre
      onChange(pickRandomTicketNumbers(pool, targetCount));
      return;
    }

    // Completar los faltantes al azar sin perder los que el usuario ya marcó manualmente
    const remainingPool = pool.filter((n) => !selectedSet.has(n));
    const needed = Math.max(0, targetCount - alreadySelected.length);
    const extra = pickRandomTicketNumbers(remainingPool, needed);
    onChange([...alreadySelected, ...extra].sort((a, b) => a - b));
  };

  const handleClear = () => {
    setLimitFeedback(null);
    onChange([]);
  };

  const hoveredOwner = hoveredNum !== null ? occupiedMap.get(hoveredNum) : undefined;
  const isHoveredLocked = hoveredNum !== null && lockedSet.has(hoveredNum);

  const statusText = (merchant: Merchant) => {
    if (merchant.paymentStatus === 'paid') return 'Pagado';
    if (merchant.paymentStatus === 'pending') return 'Con abono';
    return 'Pendiente';
  };

  return (
    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2.5">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex flex-wrap items-center gap-2">
            <span>Selección de Números (00–99)</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums border ${
                selectedNumbers.length === targetCount
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              }`}
            >
              {selectedNumbers.length} / {targetCount}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
            {availableNumbers.length} disponibles en tablero
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePickRandom}
            disabled={availableNumbers.length < targetCount}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            title="Asignar automáticamente números libres al azar"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" />
            <span>Elegir al azar</span>
          </button>

          {selectedNumbers.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-[11px] cursor-pointer transition-colors whitespace-nowrap shrink-0"
              title="Limpiar selección"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      </div>

      {/* Grilla 10x10 compacta */}
      <div className="grid grid-cols-10 gap-1">
        {ALL_BOARD_NUMBERS.map((num) => {
          const owner = occupiedMap.get(num);
          const isLockedSelf = lockedSet.has(num);
          const isSelected = selectedSet.has(num);
          const label = formatTicketNumber(num);

          let cellClass =
            'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-600 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/40 cursor-pointer';
          let tooltip = `Número ${label} — Disponible`;

          if (isLockedSelf) {
            cellClass =
              'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 border-slate-300 dark:border-slate-600 cursor-not-allowed opacity-80';
            tooltip = `Número ${label} — Ya asignado a este patrocinador`;
          } else if (owner) {
            if (owner.paymentStatus === 'paid') {
              cellClass =
                'bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80 cursor-not-allowed opacity-75';
            } else if (owner.paymentStatus === 'pending') {
              cellClass =
                'bg-amber-100/80 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/80 cursor-not-allowed opacity-80';
            } else {
              cellClass =
                'bg-rose-100/80 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/80 cursor-not-allowed opacity-80';
            }
            tooltip = `Número ${label} — Ocupado por ${owner.name} (${statusText(owner)})`;
          } else if (isSelected) {
            cellClass =
              'bg-emerald-700 text-white border-emerald-800 shadow-xs ring-1 ring-emerald-600 cursor-pointer font-bold';
            tooltip = `Número ${label} — Seleccionado`;
          }

          return (
            <button
              key={num}
              type="button"
              onClick={() => handleToggleNumber(num)}
              onMouseEnter={() => setHoveredNum(num)}
              onMouseLeave={() => setHoveredNum(null)}
              disabled={Boolean(owner) || isLockedSelf}
              title={tooltip}
              aria-label={tooltip}
              className={`h-7 sm:h-8 rounded-md border text-[11px] font-semibold tabular-nums flex items-center justify-center transition-colors ${cellClass}`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Leyenda y feedback al pasar el cursor */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-white border border-slate-300 dark:bg-slate-900 dark:border-slate-600" />
            Libre
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-700" />
            Elegido
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-300" />
            Pagado
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-300" />
            Con abono / Pendiente
          </span>
        </div>

        <div className="font-medium text-slate-600 dark:text-slate-300 truncate max-w-full">
          {hoveredOwner ? (
            <span>
              N.º <strong className="tabular-nums">{formatTicketNumber(hoveredNum!)}</strong>:{' '}
              {hoveredOwner.name} ({statusText(hoveredOwner)})
            </span>
          ) : isHoveredLocked ? (
            <span>
              N.º <strong className="tabular-nums">{formatTicketNumber(hoveredNum!)}</strong>: ya
              pertenece a este patrocinador
            </span>
          ) : selectedNumbers.length > 0 ? (
            <span className="tabular-nums">
              Elegidos: {selectedNumbers.map(formatTicketNumber).join(', ')}
            </span>
          ) : (
            <span>Haz clic en los cuadros libres o usa &ldquo;Elegir al azar&rdquo;</span>
          )}
        </div>
      </div>

      {limitFeedback && (
        <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5">
          {limitFeedback}
        </p>
      )}
    </div>
  );
};
