import Dexie, { type Table } from 'dexie';
import type { Merchant } from '../../domain/models/Merchant';
import type { RaffleStats } from '../../domain/models/RaffleStats';
import {
  ALL_BOARD_NUMBERS,
  MAX_RAFFLE_TICKETS,
  normalizeTicketNumbers,
} from '../utils/ticketNumbers';

export class AppDatabase extends Dexie {
  merchants!: Table<Merchant, string>;
  raffleStats!: Table<RaffleStats, string>;

  constructor() {
    super('RaffleSponsorsDB_v2');
    this.version(1).stores({
      merchants: 'id, name, paymentStatus, createdAt, ticketsCount, currency',
      raffleStats: 'id',
    });
  }
}

export const db = new AppDatabase();

export const IS_SEEDED_KEY = 'app_db_seeded_v1';

async function migrateExistingMerchantsIfNeeded(): Promise<void> {
  const existing = await db.merchants.toArray();
  if (existing.length === 0) return;

  const usedNumbers = new Set<number>();
  for (const m of existing) {
    if (Array.isArray(m.ticketNumbers)) {
      for (const n of normalizeTicketNumbers(m.ticketNumbers)) {
        usedNumbers.add(n);
      }
    }
  }

  const freePool = ALL_BOARD_NUMBERS.filter((n) => !usedNumbers.has(n));
  let freeCursor = 0;

  const updates: Merchant[] = [];
  for (const m of existing) {
    let needsUpdate = false;
    let ticketNumbers = Array.isArray(m.ticketNumbers)
      ? normalizeTicketNumbers(m.ticketNumbers)
      : [];

    if (ticketNumbers.length === 0 && m.ticketsCount > 0) {
      const assigned: number[] = [];
      const needed = Math.min(m.ticketsCount, freePool.length - freeCursor);
      for (let i = 0; i < needed; i += 1) {
        assigned.push(freePool[freeCursor]);
        freeCursor += 1;
      }
      ticketNumbers = assigned.sort((a, b) => a - b);
      needsUpdate = true;
    }

    const logoReceived =
      typeof m.logoReceived === 'boolean' ? m.logoReceived : Boolean(m.logoUrl?.trim());
    if (typeof m.logoReceived !== 'boolean') needsUpdate = true;

    const adActive = typeof m.adActive === 'boolean' ? m.adActive : false;
    if (typeof m.adActive !== 'boolean') needsUpdate = true;

    const hasMissingMethodOrCurrency =
      Array.isArray(m.paymentHistory) &&
      m.paymentHistory.some((p) => !p.method || p.currency !== 'COP');
    const paymentHistory = Array.isArray(m.paymentHistory)
      ? m.paymentHistory.map((p) => ({
          ...p,
          currency: 'COP' as const,
          method: p.method || ('Efectivo' as const),
        }))
      : [];
    if (hasMissingMethodOrCurrency || m.currency !== 'COP') needsUpdate = true;

    if (needsUpdate) {
      updates.push({
        ...m,
        currency: 'COP',
        ticketNumbers,
        ticketsCount: ticketNumbers.length > 0 ? ticketNumbers.length : m.ticketsCount,
        logoReceived,
        adActive,
        paymentHistory,
      });
    }
  }

  if (updates.length > 0) {
    await db.merchants.bulkPut(updates);
  }
}

export async function ensureSeedData(): Promise<void> {
  // 1. Garantizar configuración inicial limpia de la campaña (00–99, 0 vendidos)
  const existingStats = await db.raffleStats.get('main-campaign');
  if (!existingStats) {
    await db.raffleStats.put({
      id: 'main-campaign',
      campaignName: 'Control de Patrocinios & Rifa 2026',
      totalTickets: MAX_RAFFLE_TICKETS,
      ticketsSold: 0,
      ticketPrice: 50000,
      ticketPriceCOP: 50000,
      targetRevenue: MAX_RAFFLE_TICKETS * 50000,
      winningNumber: null,
    });
  } else if (existingStats.totalTickets === 1000) {
    await db.raffleStats.put({
      ...existingStats,
      totalTickets: MAX_RAFFLE_TICKETS,
      ticketsSold: Math.min(existingStats.ticketsSold, MAX_RAFFLE_TICKETS),
      targetRevenue: MAX_RAFFLE_TICKETS * (existingStats.ticketPrice || 50000),
    });
  }

  // 2. Migrar comercios existentes si provienen de versiones anteriores sin perder datos
  await migrateExistingMerchantsIfNeeded();

  // 3. Marcar inicialización completada sin sembrar comercios demo
  if (typeof window !== 'undefined' && !localStorage.getItem(IS_SEEDED_KEY)) {
    localStorage.setItem(IS_SEEDED_KEY, 'true');
  }
}

export function resetSeedFlag(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(IS_SEEDED_KEY);
  }
}
