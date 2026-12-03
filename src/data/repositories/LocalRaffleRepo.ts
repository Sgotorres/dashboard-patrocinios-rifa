import { db } from '../../core/config/dbClient';
import { MAX_RAFFLE_TICKETS } from '../../core/utils/ticketNumbers';
import type { RaffleStats, UpdateRaffleStatsDTO } from '../../domain/models/RaffleStats';
import type { IRaffleRepository } from '../../domain/repositories/IRaffleRepository';

export const CAMPAIGN_ID = 'main-campaign';

export const DEFAULT_RAFFLE_STATS: RaffleStats = {
  id: CAMPAIGN_ID,
  campaignName: 'Control de Patrocinios & Rifa 2026',
  totalTickets: MAX_RAFFLE_TICKETS,
  ticketsSold: 0,
  ticketPrice: 50000,
  ticketPriceCOP: 50000,
  targetRevenue: MAX_RAFFLE_TICKETS * 50000,
  winningNumber: null,
};

export class LocalRaffleRepo implements IRaffleRepository {
  async getStats(): Promise<RaffleStats> {
    try {
      const stats = await db.raffleStats.get(CAMPAIGN_ID);
      if (stats) {
        // Auto-migración segura desde la versión previa de 1000 espacios a 100 (00–99)
        if (stats.totalTickets === 1000) {
          const migrated: RaffleStats = {
            ...stats,
            totalTickets: MAX_RAFFLE_TICKETS,
            ticketsSold: Math.min(stats.ticketsSold, MAX_RAFFLE_TICKETS),
            targetRevenue: MAX_RAFFLE_TICKETS * (stats.ticketPrice || 50000),
          };
          await db.raffleStats.put(migrated);
          return migrated;
        }
        return stats;
      }

      await db.raffleStats.put(DEFAULT_RAFFLE_STATS);
      return DEFAULT_RAFFLE_STATS;
    } catch (err) {
      console.warn('Advertencia al consultar raffleStats en IndexedDB, usando valores por defecto:', err);
      return DEFAULT_RAFFLE_STATS;
    }
  }

  async updateStats(dto: UpdateRaffleStatsDTO): Promise<RaffleStats> {
    const current = await this.getStats();
    const rawTotal =
      dto.totalTickets !== undefined ? dto.totalTickets : current.totalTickets;
    const totalTickets = Math.max(1, Math.min(MAX_RAFFLE_TICKETS, Math.trunc(rawTotal)));
    const ticketPrice =
      dto.ticketPrice !== undefined ? Math.max(0, dto.ticketPrice) : current.ticketPrice;
    const ticketsSold =
      dto.ticketsSold !== undefined ? Math.max(0, dto.ticketsSold) : current.ticketsSold;
    const campaignName = dto.campaignName?.trim() || current.campaignName;
    const targetRevenue = totalTickets * ticketPrice;

    const winningNumber =
      dto.winningNumber !== undefined
        ? dto.winningNumber === null
          ? null
          : Math.max(0, Math.min(MAX_RAFFLE_TICKETS - 1, Math.trunc(dto.winningNumber)))
        : current.winningNumber ?? null;

    const updated: RaffleStats = {
      id: CAMPAIGN_ID,
      campaignName,
      totalTickets,
      ticketsSold: Math.min(ticketsSold, totalTickets),
      ticketPrice,
      ticketPriceCOP: dto.ticketPriceCOP ?? current.ticketPriceCOP ?? 50000,
      targetRevenue,
      winningNumber,
    };

    await db.raffleStats.put(updated);
    return updated;
  }

  async adjustTicketsSold(delta: number): Promise<RaffleStats> {
    const current = await this.getStats();
    const nextSold = Math.max(0, Math.min(current.totalTickets, current.ticketsSold + delta));
    const updated: RaffleStats = { ...current, ticketsSold: nextSold };
    await db.raffleStats.put(updated);
    return updated;
  }

  async recalculateSoldFromMerchants(merchantsTicketsSum: number): Promise<RaffleStats> {
    const current = await this.getStats();
    const clampedSold = Math.max(0, Math.min(current.totalTickets, merchantsTicketsSum));
    const updated: RaffleStats = { ...current, ticketsSold: clampedSold };
    await db.raffleStats.put(updated);
    return updated;
  }
}
