import { describe, it, expect } from 'vitest';
import {
  createMerchantSchema,
  updateMerchantSchema,
  paymentSchema,
} from '../merchantSchemas';

describe('Merchant Validation Schemas (Zod)', () => {
  describe('createMerchantSchema', () => {
    it('debe validar exitosamente un patrocinador válido con números 00–99 y normalizar currency a COP', () => {
      const valid = {
        name: 'Restaurante El Paisa',
        phone: '3001234567',
        currency: 'USD',
        ticketsCount: 4,
        ticketNumbers: [0, 5, 42, 99],
        ticketPrice: 50000,
        initialNote: 'Entregó $50 USD a tasa 4.000',
      };

      const result = createMerchantSchema.safeParse(valid);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.currency).toBe('COP');
        expect(result.data.initialNote).toBe('Entregó $50 USD a tasa 4.000');
      }
    });

    it('debe rechazar números fuera del rango 00–99 o cantidad superior a 100', () => {
      const outOfRange = createMerchantSchema.safeParse({
        name: 'Comercio Prueba',
        phone: '3001234567',
        ticketsCount: 1,
        ticketNumbers: [100],
        ticketPrice: 50000,
      });
      expect(outOfRange.success).toBe(false);

      const tooMany = createMerchantSchema.safeParse({
        name: 'Comercio Prueba',
        phone: '3001234567',
        ticketsCount: 101,
        ticketNumbers: Array.from({ length: 100 }, (_, i) => i),
        ticketPrice: 50000,
      });
      expect(tooMany.success).toBe(false);
    });

    it('debe rechazar cuando ticketNumbers.length no coincide con ticketsCount', () => {
      const mismatch = createMerchantSchema.safeParse({
        name: 'Comercio Prueba',
        phone: '3001234567',
        ticketsCount: 3,
        ticketNumbers: [1, 2],
        ticketPrice: 50000,
      });
      expect(mismatch.success).toBe(false);
    });

    it('debe validar que en estado pending se cumpla 0 < amountPaid < totalFee', () => {
      const zeroPaid = createMerchantSchema.safeParse({
        name: 'Comercio Abono',
        phone: '3001234567',
        ticketsCount: 2,
        ticketNumbers: [10, 11],
        ticketPrice: 50000,
        paymentStatus: 'pending',
        amountPaid: 0,
      });
      expect(zeroPaid.success).toBe(false);

      const fullPaid = createMerchantSchema.safeParse({
        name: 'Comercio Abono',
        phone: '3001234567',
        ticketsCount: 2,
        ticketNumbers: [10, 11],
        ticketPrice: 50000,
        paymentStatus: 'pending',
        amountPaid: 100000,
      });
      expect(fullPaid.success).toBe(false);

      const validPending = createMerchantSchema.safeParse({
        name: 'Comercio Abono',
        phone: '3001234567',
        ticketsCount: 2,
        ticketNumbers: [10, 11],
        ticketPrice: 50000,
        paymentStatus: 'pending',
        amountPaid: 40000,
        initialMethod: 'Nequi',
      });
      expect(validPending.success).toBe(true);
    });

    it('debe rechazar nombres muy cortos y teléfonos menores a 5 dígitos', () => {
      const invalid = {
        name: 'A',
        phone: '12',
        ticketsCount: 1,
        ticketNumbers: [0],
        ticketPrice: 50000,
      };

      const result = createMerchantSchema.safeParse(invalid);
      expect(result.success).toBe(false);
      if (!result.success) {
        const issues = result.error.issues.map((i) => i.path[0]);
        expect(issues).toContain('name');
        expect(issues).toContain('phone');
      }
    });
  });

  describe('paymentSchema', () => {
    it('debe aceptar montos positivos con método de pago válido', () => {
      const result = paymentSchema.safeParse({
        amount: 50000,
        note: 'Pago en caja',
        method: 'Transferencia',
      });
      expect(result.success).toBe(true);
    });

    it('debe rechazar montos negativos o cero y métodos inválidos', () => {
      expect(paymentSchema.safeParse({ amount: 0 }).success).toBe(false);
      expect(paymentSchema.safeParse({ amount: -50 }).success).toBe(false);
      expect(paymentSchema.safeParse({ amount: 50, method: 'Cheque' }).success).toBe(false);
    });
  });

  describe('updateMerchantSchema', () => {
    it('debe permitir actualizaciones parciales válidas', () => {
      const result = updateMerchantSchema.safeParse({
        name: 'Nuevo Nombre',
        ticketsCount: 2,
        ticketNumbers: [14, 15],
        logoReceived: true,
        adActive: true,
      });
      expect(result.success).toBe(true);
    });
  });
});
