import { create } from 'zustand';
import { raffleRepository } from '../../core/di/container';
import { DEFAULT_RAFFLE_STATS } from '../../data/repositories/LocalRaffleRepo';
import type { RaffleStats, UpdateRaffleStatsDTO } from '../../domain/models/RaffleStats';
import { recordDataChange } from '../../core/utils/backupManager';

interface RaffleStatsState {
  stats: RaffleStats | null;
  loading: boolean;
  initialized: boolean;
  loadStats: () => Promise<void>;
  adjustSold: (delta: number) => Promise<void>;
  updateCampaign: (dto: UpdateRaffleStatsDTO) => Promise<RaffleStats>;
}

export const useRaffleStatsStore = create<RaffleStatsState>((set, get) => ({
  stats: null,
  loading: true,
  initialized: false,

  loadStats: async () => {
    try {
      const data = await raffleRepository.getStats();
      set({ stats: data || DEFAULT_RAFFLE_STATS, loading: false, initialized: true });
    } catch (err) {
      console.warn('No se pudo obtener la configuración de la rifa, usando valores por defecto:', err);
      set({ stats: DEFAULT_RAFFLE_STATS, loading: false, initialized: true });
    }
  },

  adjustSold: async (delta: number) => {
    if (!get().stats) return;
    try {
      const updated = await raffleRepository.adjustTicketsSold(delta);
      set({ stats: updated });
    } catch (err) {
      console.warn('Error al ajustar boletos vendidos:', err);
    }
  },

  updateCampaign: async (dto: UpdateRaffleStatsDTO) => {
    const updated = await raffleRepository.updateStats(dto);
    set({ stats: updated });
    recordDataChange();
    return updated;
  },
}));
