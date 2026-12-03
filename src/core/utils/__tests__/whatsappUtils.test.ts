import { describe, it, expect } from 'vitest';
import {
  buildDebtReminderMessage,
  buildPaymentReceiptMessage,
  buildWhatsAppUrl,
  buildWinnerNotificationMessage,
  normalizeWhatsAppPhone,
} from '../whatsappUtils';
import type { Merchant } from '../../../domain/models/Merchant';

const makeMerchant = (overrides: Partial<Merchant> = {}): Merchant => ({
  id: 'm1',
  name: 'Panadería Sol',
  address: 'Calle 1',
  phone: '3101234567',
  currency: 'COP',
  ticketsCount: 2,
  ticketNumbers: [3, 14],
  ticketPrice: 50000,
  totalFee: 100000,
  amountPaid: 40000,
  paymentStatus: 'pending',
  paymentHistory: [],
  logoReceived: false,
  adActive: false,
  createdAt: '2026-12-03T10:00:00.000Z',
  updatedAt: '2026-12-03T10:00:00.000Z',
  ...overrides,
});

describe('whatsappUtils - Normalización de teléfonos +58 / +57 y mensajes COP', () => {
  it('debe eliminar el 0 tras +58 en números venezolanos (+58 0414... -> 58414...)', () => {
    expect(normalizeWhatsAppPhone('+58 04149741709')).toBe('584149741709');
    expect(normalizeWhatsAppPhone('58 0424-1234567')).toBe('584241234567');
    expect(normalizeWhatsAppPhone('0058 0412 5556677')).toBe('584125556677');
  });

  it('debe convertir líneas locales venezolanas de 11 dígitos (0414, 0424, 0412, 0416, 0426) a 58...', () => {
    expect(normalizeWhatsAppPhone('04149741709')).toBe('584149741709');
    expect(normalizeWhatsAppPhone('0424-123-4567')).toBe('584241234567');
    expect(normalizeWhatsAppPhone('0412 9998877')).toBe('584129998877');
    expect(normalizeWhatsAppPhone('04161112233')).toBe('584161112233');
    expect(normalizeWhatsAppPhone('04264445566')).toBe('584264445566');
  });

  it('debe conservar +57 y anteponer 57 a números locales colombianos de 10 dígitos', () => {
    expect(normalizeWhatsAppPhone('+57 310 123 4567')).toBe('573101234567');
    expect(normalizeWhatsAppPhone('+57 315-987-6543')).toBe('573159876543');
    expect(normalizeWhatsAppPhone('3101234567')).toBe('573101234567');
    expect(normalizeWhatsAppPhone('310 123 4567')).toBe('573101234567');
  });

  it('debe armar mensajes de comprobante, cobranza y notificación de ganador en COP', () => {
    const m = makeMerchant();

    const receiptMsg = buildPaymentReceiptMessage({
      merchant: m,
      paymentAmount: 40000,
      paymentMethod: 'Nequi',
    });
    expect(receiptMsg).toContain('Panadería Sol');
    expect(receiptMsg).toContain('03, 14');
    expect(receiptMsg).toContain('Nequi');
    expect(receiptMsg).toContain('COP');

    const reminderMsg = buildDebtReminderMessage(m);
    expect(reminderMsg).toContain('03, 14');
    expect(reminderMsg).toContain('60.000');

    const url = buildWhatsAppUrl(m.phone, reminderMsg);
    expect(url.startsWith('https://wa.me/573101234567?text=')).toBe(true);

    const winnerPendingMsg = buildWinnerNotificationMessage(m, 3, 'Rifa 2026');
    expect(winnerPendingMsg).toContain('*03*');
    expect(winnerPendingMsg).toContain('60.000');

    const paidMerchant = makeMerchant({ amountPaid: 100000, paymentStatus: 'paid' });
    const winnerPaidMsg = buildWinnerNotificationMessage(paidMerchant, 14, 'Rifa 2026');
    expect(winnerPaidMsg).toContain('SOLVENTE');
  });
});
