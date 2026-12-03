import { describe, it, expect, beforeEach, vi } from 'vitest';
import { db } from '../../../core/config/dbClient';

vi.mock('../../../core/config/dbClient', () => {
  let mockStore: Record<string, any> = {};
  return {
    CAMPAIGN_ID: 'main-campaign',
    db: {
      raffleStats: {
        get: vi.fn(async (id: string) => mockStore[id] || undefined),
        put: vi.fn(async (item: any) => {
          mockStore[item.id] = item;
          return item.id;
        }),
        clear: vi.fn(async () => {
          mockStore = {};
        }),
      },
    },
  };
});

import { LocalRaffleRepo, DEFAULT_RAFFLE_STATS, CAMPAIGN_ID } from '../LocalRaffleRepo';

describe('LocalRaffleRepo - Regla de 100 espacios y auto-migración', () => {
  const repo = new LocalRaffleRepo();

  beforeEach(async () => {
    await db.raffleStats.clear();
  });

  it('debe usar totalTickets = 100 por defecto cuando la base de datos está vacía', async () => {
    const stats = await repo.getStats();
    expect(stats).toBeDefined();
    expect(stats.id).toBe(CAMPAIGN_ID);
    expect(stats.totalTickets).toBe(100);
    expect(stats.targetRevenue).toBe(5000000);
    expect(DEFAULT_RAFFLE_STATS.totalTickets).toBe(100);

    const persisted = await db.raffleStats.get(CAMPAIGN_ID);
    expect(persisted?.totalTickets).toBe(100);
  });

  it('debe auto-migrar un registro legado con totalTickets === 1000 a 100 sin borrar datos', async () => {
    await db.raffleStats.put({
      id: CAMPAIGN_ID,
      campaignName: 'Campaña Previa',
      totalTickets: 1000,
      ticketsSold: 42,
      ticketPrice: 50000,
      ticketPriceCOP: 50000,
      ticketPriceUSD: 10,
      targetRevenue: 50000000,
    });

    const stats = await repo.getStats();
    expect(stats.totalTickets).toBe(100);
    expect(stats.ticketsSold).toBe(42);
    expect(stats.campaignName).toBe('Campaña Previa');
    expect(stats.targetRevenue).toBe(5000000);
  });

  it('debe limitar totalTickets a máximo 100 al actualizar estadísticas', async () => {
    const updated = await repo.updateStats({ campaignName: 'Campaña 2027', totalTickets: 500 });
    expect(updated.campaignName).toBe('Campaña 2027');
    expect(updated.totalTickets).toBe(100);
    expect(updated.targetRevenue).toBe(100 * updated.ticketPrice);
  });

  it('debe recalcular ticketsSold hacia abajo al liberar espacios de comercios eliminados', async () => {
    await repo.updateStats({ totalTickets: 100, ticketsSold: 50 });
    const recalculated = await repo.recalculateSoldFromMerchants(35);
    expect(recalculated.ticketsSold).toBe(35);
  });

  it('debe retornar DEFAULT_RAFFLE_STATS si la consulta arroja una excepción', async () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    (db.raffleStats.get as any).mockRejectedValueOnce(new Error('IndexedDB corrupta'));

    const stats = await repo.getStats();
    expect(stats).toEqual(DEFAULT_RAFFLE_STATS);
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
