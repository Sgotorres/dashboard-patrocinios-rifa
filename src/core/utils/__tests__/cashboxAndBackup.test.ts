import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateCashboxByMethod,
  calculateCashboxToday,
  calculateMerchantFinances,
  matchesOperationalFilter,
} from '../../../presentation/stores/useMerchantsStore';
import {
  BACKUP_MAX_AGE_MS,
  BACKUP_MAX_CHANGES,
  getBackupStatus,
  markBackupCompleted,
  recordDataChange,
} from '../backupManager';
import {
  formatTicketList,
  formatTicketNumber,
  getAvailableTicketNumbers,
  normalizeTicketNumbers,
  pickRandomTicketNumbers,
} from '../ticketNumbers';
import type { Merchant } from '../../../domain/models/Merchant';

const makeMerchant = (overrides: Partial<Merchant>): Merchant => ({
  id: 'm1',
  name: 'Comercio Test',
  address: 'Calle 1',
  phone: '310 123 4567',
  currency: 'COP',
  ticketsCount: 2,
  ticketNumbers: [0, 5],
  ticketPrice: 50000,
  totalFee: 100000,
  amountPaid: 50000,
  paymentStatus: 'pending',
  paymentHistory: [],
  logoReceived: false,
  adActive: false,
  createdAt: '2026-12-03T10:00:00.000Z',
  updatedAt: '2026-12-03T10:00:00.000Z',
  ...overrides,
});

describe('calculateCashboxToday, calculateCashboxByMethod y finanzas en COP', () => {
  it('debe sumar exclusivamente pagos del día local actual en COP y desglosar por método de pago', () => {
    const today = new Date(2026, 11, 3, 14, 30, 0); // 2026-12-03 local
    const todayMid = new Date(2026, 11, 3, 9, 15, 0).toISOString();
    const todayLate = new Date(2026, 11, 3, 16, 45, 0).toISOString();
    const yesterday = new Date(2026, 11, 2, 20, 0, 0).toISOString();

    const merchants: Merchant[] = [
      makeMerchant({
        id: 'm-1',
        totalFee: 200000,
        amountPaid: 150000,
        paymentHistory: [
          { id: 'p1', amount: 50000, date: todayMid, currency: 'COP', method: 'Nequi' },
          { id: 'p2', amount: 100000, date: yesterday, currency: 'COP', method: 'Efectivo' },
        ],
      }),
      makeMerchant({
        id: 'm-2',
        totalFee: 150000,
        amountPaid: 100000,
        paymentHistory: [
          { id: 'p3', amount: 100000, date: todayLate, currency: 'COP', method: 'Transferencia' },
        ],
      }),
    ];

    const summary = calculateCashboxToday(merchants, today);
    expect(summary.totalTodayCOP).toBe(150000);
    expect(summary.countToday).toBe(2);
    expect(summary.byMethod.Nequi).toBe(1);
    expect(summary.byMethod.Transferencia).toBe(1);
    expect(summary.byMethod.Efectivo).toBeUndefined();

    const methodCashbox = calculateCashboxByMethod(merchants, today);
    expect(methodCashbox.totalAccumulatedCOP).toBe(250000);
    expect(methodCashbox.totalTodayCOP).toBe(150000);
    expect(methodCashbox.items.find((i) => i.method === 'Efectivo')).toEqual({
      method: 'Efectivo',
      totalAccumulated: 100000,
      totalToday: 0,
      countAccumulated: 1,
      countToday: 0,
    });
    expect(methodCashbox.items.find((i) => i.method === 'Nequi')).toEqual({
      method: 'Nequi',
      totalAccumulated: 50000,
      totalToday: 50000,
      countAccumulated: 1,
      countToday: 1,
    });

    const finances = calculateMerchantFinances(merchants);
    expect(finances.totalInvoiced).toBe(350000);
    expect(finances.totalRaised).toBe(250000);
    expect(finances.pendingReceivable).toBe(100000);
  });

  it('debe filtrar correctamente comercios por pauta operativa pendiente', () => {
    const noLogo = makeMerchant({ id: 'a', logoReceived: false, adActive: true, paymentStatus: 'paid' });
    const inactiveAd = makeMerchant({ id: 'b', logoReceived: true, adActive: false, paymentStatus: 'unpaid' });
    const paidPendingAd = makeMerchant({ id: 'c', logoReceived: true, adActive: false, paymentStatus: 'paid' });
    const ready = makeMerchant({ id: 'd', logoReceived: true, adActive: true, paymentStatus: 'paid' });

    expect(matchesOperationalFilter(noLogo, 'no-logo')).toBe(true);
    expect(matchesOperationalFilter(inactiveAd, 'no-logo')).toBe(false);
    expect(matchesOperationalFilter(inactiveAd, 'inactive-ad')).toBe(true);
    expect(matchesOperationalFilter(paidPendingAd, 'paid-pending-ad')).toBe(true);
    expect(matchesOperationalFilter(inactiveAd, 'paid-pending-ad')).toBe(false);
    expect(matchesOperationalFilter(ready, 'paid-pending-ad')).toBe(false);
  });
});

describe('backupManager - Alerta preventiva (>7 días o >5 cambios)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('debe activar alerta cuando se superan 5 cambios sin respaldar y reiniciar al completar respaldo', () => {
    const baseTime = '2026-12-03T10:00:00.000Z';
    markBackupCompleted(baseTime);

    for (let i = 0; i < BACKUP_MAX_CHANGES; i += 1) {
      const status = recordDataChange(baseTime);
      expect(status.needsBackup).toBe(false);
    }

    const triggered = recordDataChange(baseTime);
    expect(triggered.changesSinceBackup).toBe(6);
    expect(triggered.needsBackup).toBe(true);
    expect(triggered.reason).toBe('changes');

    const reset = markBackupCompleted('2026-12-03T11:00:00.000Z');
    expect(reset.changesSinceBackup).toBe(0);
    expect(reset.needsBackup).toBe(false);
    expect(reset.isOverdue7Days).toBe(false);
    expect(reset.reason).toBe('ok');
  });

  it('debe activar alerta cuando pasan más de 7 días desde el último respaldo', () => {
    const startMs = Date.parse('2026-11-20T10:00:00.000Z');
    markBackupCompleted(new Date(startMs).toISOString());

    const beforeLimit = getBackupStatus(startMs + BACKUP_MAX_AGE_MS - 1000);
    expect(beforeLimit.needsBackup).toBe(false);
    expect(beforeLimit.isOverdue7Days).toBe(false);

    const afterLimit = getBackupStatus(startMs + BACKUP_MAX_AGE_MS + 1000);
    expect(afterLimit.needsBackup).toBe(true);
    expect(afterLimit.isOverdue7Days).toBe(true);
    expect(afterLimit.daysSinceLastBackup).toBeGreaterThanOrEqual(7);
    expect(afterLimit.reason).toBe('stale');
  });
});

describe('ticketNumbers', () => {
  it('debe formatear números 00–99, detectar disponibles y elegir al azar sin duplicados', () => {
    expect(formatTicketNumber(0)).toBe('00');
    expect(formatTicketNumber(7)).toBe('07');
    expect(formatTicketNumber(99)).toBe('99');
    expect(normalizeTicketNumbers([99, 2, 2, -1, 100, 5])).toEqual([2, 5, 99]);
    expect(formatTicketList([12, 3])).toBe('03, 12');

    const m = makeMerchant({ ticketNumbers: [0, 1, 2] });
    const available = getAvailableTicketNumbers([m]);
    expect(available).toHaveLength(97);
    expect(available).not.toContain(0);

    const randomPick = pickRandomTicketNumbers(available, 5);
    expect(randomPick).toHaveLength(5);
    expect(new Set(randomPick).size).toBe(5);
  });
});
