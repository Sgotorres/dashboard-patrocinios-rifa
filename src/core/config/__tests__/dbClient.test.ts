import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Merchant } from '../../../domain/models/Merchant';
import type { RaffleStats } from '../../../domain/models/RaffleStats';

const mockState = vi.hoisted(() => ({
  merchants: [] as Merchant[],
  stats: {} as Record<string, RaffleStats>,
}));

vi.mock('dexie', () => {
  class MockDexie {
    version() {
      return {
        stores: () => ({}),
      };
    }
  }
  return { default: MockDexie };
});

import { db, ensureSeedData, IS_SEEDED_KEY } from '../dbClient';

describe('dbClient - Arranque limpio en producción y migración segura', () => {
  beforeEach(() => {
    mockState.merchants = [];
    mockState.stats = {};
    localStorage.clear();

    db.raffleStats = {
      get: vi.fn(async (id: string) => mockState.stats[id]),
      put: vi.fn(async (item: RaffleStats) => {
        mockState.stats[item.id] = item;
        return item.id;
      }),
    } as unknown as typeof db.raffleStats;

    db.merchants = {
      toArray: vi.fn(async () => [...mockState.merchants]),
      bulkPut: vi.fn(async (items: Merchant[]) => {
        for (const item of items) {
          const idx = mockState.merchants.findIndex((m) => m.id === item.id);
          if (idx >= 0) {
            mockState.merchants[idx] = item;
          } else {
            mockState.merchants.push(item);
          }
        }
        return items.map((i) => i.id);
      }),
      bulkAdd: vi.fn(async (items: Merchant[]) => {
        mockState.merchants.push(...items);
        return items.map((i) => i.id);
      }),
      count: vi.fn(async () => mockState.merchants.length),
    } as unknown as typeof db.merchants;
  });

  it('inicializa main-campaign con ticketsSold = 0 y sin sembrar comercios demo', async () => {
    await ensureSeedData();

    expect(mockState.merchants).toHaveLength(0);
    expect(db.merchants.bulkAdd).not.toHaveBeenCalled();

    const campaign = mockState.stats['main-campaign'];
    expect(campaign).toEqual({
      id: 'main-campaign',
      campaignName: 'Control de Patrocinios & Rifa 2026',
      totalTickets: 100,
      ticketsSold: 0,
      ticketPrice: 50000,
      ticketPriceCOP: 50000,
      targetRevenue: 5000000,
      winningNumber: null,
    });
    expect(localStorage.getItem(IS_SEEDED_KEY)).toBe('true');
  });

  it('migra comercios existentes legados y límite 1000 -> 100 sin perder datos', async () => {
    mockState.stats['main-campaign'] = {
      id: 'main-campaign',
      campaignName: 'Campaña Previa',
      totalTickets: 1000,
      ticketsSold: 3,
      ticketPrice: 50000,
      ticketPriceCOP: 50000,
      targetRevenue: 50000000,
      winningNumber: null,
    };

    const legacyMerchant = {
      id: 'legacy-1',
      name: 'Comercio Legado',
      address: 'Centro',
      phone: '3101234567',
      logoUrl: 'https://example.com/logo.png',
      currency: 'USD',
      ticketsCount: 2,
      ticketPrice: 50000,
      totalFee: 100000,
      amountPaid: 50000,
      paymentStatus: 'pending',
      paymentHistory: [
        {
          id: 'p-1',
          amount: 50000,
          date: '2026-10-01T12:00:00.000Z',
          currency: 'USD',
        },
      ],
      createdAt: '2026-10-01T12:00:00.000Z',
      updatedAt: '2026-10-01T12:00:00.000Z',
    } as unknown as Merchant;

    mockState.merchants.push(legacyMerchant);

    await ensureSeedData();

    expect(mockState.stats['main-campaign'].totalTickets).toBe(100);
    expect(mockState.stats['main-campaign'].ticketsSold).toBe(3);

    const migrated = mockState.merchants[0];
    expect(migrated.currency).toBe('COP');
    expect(migrated.ticketNumbers).toEqual([0, 1]);
    expect(migrated.logoReceived).toBe(true);
    expect(migrated.adActive).toBe(false);
    expect(migrated.paymentHistory[0].currency).toBe('COP');
    expect(migrated.paymentHistory[0].method).toBe('Efectivo');
  });
});
