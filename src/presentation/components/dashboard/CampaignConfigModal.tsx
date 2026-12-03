import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { FormattedMoneyInput } from '../common/FormattedMoneyInput';
import type { RaffleStats, UpdateRaffleStatsDTO } from '../../../domain/models/RaffleStats';
import { MAX_RAFFLE_TICKETS } from '../../../core/utils/ticketNumbers';
import { Target, Megaphone, AlertTriangle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  stats: RaffleStats | null;
  onSave: (dto: UpdateRaffleStatsDTO) => Promise<RaffleStats>;
}

interface FormProps {
  stats: RaffleStats | null;
  onClose: () => void;
  onSave: (dto: UpdateRaffleStatsDTO) => Promise<RaffleStats>;
}

const CampaignConfigForm: React.FC<FormProps> = ({ stats, onClose, onSave }) => {
  const [name, setName] = useState(stats?.campaignName || 'Control de Patrocinios & Rifa 2026');
  const [total, setTotal] = useState(
    String(Math.min(MAX_RAFFLE_TICKETS, stats?.totalTickets ?? MAX_RAFFLE_TICKETS))
  );
  const [priceCOP, setPriceCOP] = useState<number>(stats?.ticketPriceCOP ?? stats?.ticketPrice ?? 50000);
  const [saving, setSaving] = useState(false);

  const parsedTotal = parseInt(total, 10) || MAX_RAFFLE_TICKETS;
  const exceedsBoard = parsedTotal > MAX_RAFFLE_TICKETS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (exceedsBoard) return;
    setSaving(true);
    try {
      const tickets = Math.max(1, Math.min(MAX_RAFFLE_TICKETS, parsedTotal));
      await onSave({
        campaignName: name.trim(),
        totalTickets: tickets,
        ticketPrice: priceCOP,
        ticketPriceCOP: priceCOP,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs">
      <div>
        <label className="font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
          <Megaphone className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>Nombre de la Campaña</span>
        </label>
        <input
          type="text"
          required
          placeholder="Ej: Control de Patrocinios & Rifa 2026"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-700"
        />
      </div>

      <div>
        <label className="font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>Total de Espacios del Tablero (00–99) *</span>
        </label>
        <input
          type="number"
          min="1"
          max={MAX_RAFFLE_TICKETS}
          step="1"
          required
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          className="w-full bg-slate-50 dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 font-bold tabular-nums focus:outline-none focus:border-emerald-700 text-sm"
        />
        {exceedsBoard ? (
          <div className="mt-1.5 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 flex items-start gap-1.5 text-[11px] font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              El tablero de rifa 00–99 admite máximo {MAX_RAFFLE_TICKETS} espacios. Ajusta el
              valor a {MAX_RAFFLE_TICKETS} o menos para guardar.
            </span>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
            El tablero estándar es de {MAX_RAFFLE_TICKETS} números (00 al 99).
          </p>
        )}
      </div>

      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-[#E2E8F0] dark:border-slate-700">
        <label className="font-semibold text-slate-700 dark:text-slate-300 mb-1 block">
          Precio Base por Espacio en COP ($)
        </label>
        <FormattedMoneyInput
          value={priceCOP}
          onValueChange={setPriceCOP}
          required
          className="w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-3 py-2 font-bold text-slate-900 dark:text-white"
        />
        <span className="text-[10px] text-slate-400 mt-1 block tabular-nums">
          Ej: 50.000 COP por cada número del tablero
        </span>
      </div>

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
          disabled={saving || exceedsBoard}
          className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold disabled:opacity-40 cursor-pointer shadow-xs"
        >
          {saving ? 'Guardando...' : 'Guardar Configuración'}
        </button>
      </div>
    </form>
  );
};

export const CampaignConfigModal: React.FC<Props> = ({
  isOpen,
  onClose,
  stats,
  onSave,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configuración de la Campaña"
      subtitle="Nombre de campaña, límite 00–99 y tarifa base en COP"
      maxWidth="sm"
    >
      {isOpen && (
        <CampaignConfigForm
          key={stats ? stats.id + stats.campaignName + stats.totalTickets : 'config'}
          stats={stats}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </Modal>
  );
};
