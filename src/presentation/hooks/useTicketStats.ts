import { useEffect } from 'react';
import { useRaffleStatsStore } from '../stores/useRaffleStatsStore';

export function useTicketStats() {
  const stats = useRaffleStatsStore((s) => s.stats);
  const loading = useRaffleStatsStore((s) => s.loading);
  const initialized = useRaffleStatsStore((s) => s.initialized);
  const loadStats = useRaffleStatsStore((s) => s.loadStats);
  const adjustSold = useRaffleStatsStore((s) => s.adjustSold);
  const updateCampaign = useRaffleStatsStore((s) => s.updateCampaign);

  useEffect(() => {
    if (!initialized) {
      void loadStats();
    }
  }, [initialized, loadStats]);

  const percentage =
    stats && stats.totalTickets > 0
      ? Math.min(100, Math.round((stats.ticketsSold / stats.totalTickets) * 100))
      : 0;

  const remainingTickets = stats
    ? Math.max(0, stats.totalTickets - stats.ticketsSold)
    : 0;

  return {
    stats,
    percentage,
    remainingTickets,
    loading,
    adjustSold,
    updateCampaign,
    refresh: loadStats,
  };
}
