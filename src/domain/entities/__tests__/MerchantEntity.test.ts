import { describe, it, expect } from 'vitest';
import { MerchantEntity } from '../MerchantEntity';
import type { Merchant } from '../../models/Merchant';

describe('MerchantEntity', () => {
  describe('create', () => {
    it('debe ordenar ticketNumbers, sincronizar ticketsCount, checklist y método inicial', () => {
      const created = MerchantEntity.create({
        name: 'Café Central',
        address: 'Calle 10',
        phone: '3101112233',
        currency: 'COP',
        ticketsCount: 3,
        ticketNumbers: [19, 2, 7],
        ticketPrice: 50000,
        amountPaid: 50000,
        paymentStatus: 'pending',
        initialMethod: 'Nequi',
      });

      expect(created.ticketNumbers).toEqual([2, 7, 19]);
      expect(created.ticketsCount).toBe(3);
      expect(created.logoReceived).toBe(false);
      expect(created.adActive).toBe(false);
      expect(created.paymentStatus).toBe('pending');
      expect(created.paymentHistory).toHaveLength(1);
      expect(created.paymentHistory[0].method).toBe('Nequi');
    });

    it('debe marcar logoReceived = true por defecto cuando incluye logoUrl', () => {
      const created = MerchantEntity.create({
        name: 'Óptica Sur',
        address: 'Cra 8',
        phone: '3100001111',
        logoUrl: 'https://example.com/logo.png',
        ticketsCount: 1,
        ticketNumbers: [0],
        ticketPrice: 50000,
        amountPaid: 0,
      });

      expect(created.logoReceived).toBe(true);
      expect(created.currency).toBe('COP');
    });

    it('debe normalizar registros legados que vengan con currency USD a COP y guardar initialNote', () => {
      const created = MerchantEntity.create({
        name: 'Bodega Frontera',
        address: 'Av. 5',
        phone: '04149741709',
        currency: 'USD',
        ticketsCount: 2,
        ticketNumbers: [10, 11],
        ticketPrice: 50000,
        amountPaid: 100000,
        paymentStatus: 'paid',
        initialNote: 'Entregó $25 USD a tasa 4.000',
        initialMethod: 'Efectivo',
      });

      expect(created.currency).toBe('COP');
      expect(created.paymentHistory[0].currency).toBe('COP');
      expect(created.paymentHistory[0].note).toBe('Entregó $25 USD a tasa 4.000');
    });
  });

  describe('calculateStatus', () => {
    it('debe marcar como unpaid si amountPaid es 0', () => {
      const result = MerchantEntity.calculateStatus(250000, 0);
      expect(result.status).toBe('unpaid');
      expect(result.paid).toBe(0);
    });

    it('debe marcar como pending si amountPaid es menor que totalFee', () => {
      const result = MerchantEntity.calculateStatus(250000, 100000);
      expect(result.status).toBe('pending');
      expect(result.paid).toBe(100000);
    });

    it('debe marcar como paid si amountPaid cubre o supera totalFee', () => {
      const result = MerchantEntity.calculateStatus(250000, 250000);
      expect(result.status).toBe('paid');
      expect(result.paid).toBe(250000);

      const overpaid = MerchantEntity.calculateStatus(250000, 300000);
      expect(overpaid.status).toBe('paid');
    });

    it('debe respetar el estado paid si se fuerza explícitamente', () => {
      const result = MerchantEntity.calculateStatus(250000, 0, 'paid');
      expect(result.status).toBe('paid');
      expect(result.paid).toBe(250000);
    });
  });

  describe('liquidate', () => {
    it('debe liquidar completamente la deuda y registrar método en el historial', () => {
      const initial: Merchant = {
        id: 'm1',
        name: 'Test Comercio',
        address: 'Calle 1',
        phone: '12345',
        currency: 'COP',
        ticketsCount: 2,
        ticketNumbers: [4, 5],
        ticketPrice: 50000,
        totalFee: 100000,
        amountPaid: 30000,
        paymentStatus: 'pending',
        paymentHistory: [],
        logoReceived: false,
        adActive: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };

      const liquidated = MerchantEntity.liquidate(initial, 'Saldo final', 'Transferencia');
      expect(liquidated.amountPaid).toBe(100000);
      expect(liquidated.paymentStatus).toBe('paid');
      expect(liquidated.paymentHistory).toHaveLength(1);
      expect(liquidated.paymentHistory[0].amount).toBe(70000);
      expect(liquidated.paymentHistory[0].method).toBe('Transferencia');
    });
  });

  describe('applyPayment', () => {
    it('debe sumar el abono en COP con método y actualizar a paid si liquida el total', () => {
      const initial: Merchant = {
        id: 'm1',
        name: 'Comercio A',
        address: 'Calle 2',
        phone: '12345',
        currency: 'COP',
        ticketsCount: 5,
        ticketNumbers: [10, 11, 12, 13, 14],
        ticketPrice: 50000,
        totalFee: 250000,
        amountPaid: 100000,
        paymentStatus: 'pending',
        paymentHistory: [],
        logoReceived: true,
        adActive: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };

      const withPayment = MerchantEntity.applyPayment(initial, 150000, 'Segundo abono', 'Pago Móvil');
      expect(withPayment.amountPaid).toBe(250000);
      expect(withPayment.paymentStatus).toBe('paid');
      expect(withPayment.paymentHistory).toHaveLength(1);
      expect(withPayment.paymentHistory[0].note).toBe('Segundo abono');
      expect(withPayment.paymentHistory[0].method).toBe('Pago Móvil');
      expect(withPayment.paymentHistory[0].currency).toBe('COP');
    });
  });

  describe('removePayment (Anulación segura de abono)', () => {
    it('debe anular un abono específico, recalcular amountPaid y degradar paymentStatus de paid a pending o unpaid', () => {
      const initial: Merchant = {
        id: 'm1',
        name: 'Comercio Anulación',
        address: 'Calle 4',
        phone: '3101112233',
        currency: 'COP',
        ticketsCount: 2,
        ticketNumbers: [1, 2],
        ticketPrice: 50000,
        totalFee: 100000,
        amountPaid: 100000,
        paymentStatus: 'paid',
        paymentHistory: [
          { id: 'p2', amount: 60000, date: '2026-01-02T00:00:00.000Z', method: 'Nequi' },
          { id: 'p1', amount: 40000, date: '2026-01-01T00:00:00.000Z', method: 'Efectivo' },
        ],
        logoReceived: true,
        adActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      };

      const afterFirstRemoval = MerchantEntity.removePayment(initial, 'p2');
      expect(afterFirstRemoval.paymentHistory).toHaveLength(1);
      expect(afterFirstRemoval.amountPaid).toBe(40000);
      expect(afterFirstRemoval.paymentStatus).toBe('pending');

      const afterSecondRemoval = MerchantEntity.removePayment(afterFirstRemoval, 'p1');
      expect(afterSecondRemoval.paymentHistory).toHaveLength(0);
      expect(afterSecondRemoval.amountPaid).toBe(0);
      expect(afterSecondRemoval.paymentStatus).toBe('unpaid');
    });

    it('debe lanzar error si el paymentId no existe en el historial', () => {
      const initial: Merchant = {
        id: 'm1',
        name: 'Comercio X',
        address: 'Calle 4',
        phone: '3101112233',
        currency: 'COP',
        ticketsCount: 1,
        ticketNumbers: [1],
        ticketPrice: 50000,
        totalFee: 50000,
        amountPaid: 0,
        paymentStatus: 'unpaid',
        paymentHistory: [],
        logoReceived: false,
        adActive: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };

      expect(() => MerchantEntity.removePayment(initial, 'inexistente')).toThrow(/no encontrado/i);
    });
  });

  describe('adjustTickets', () => {
    it('debe añadir nuevos ticketNumbers ordenados y recalcular totalFee', () => {
      const initial: Merchant = {
        id: 'm1',
        name: 'Comercio B',
        address: 'Calle 3',
        phone: '12345',
        currency: 'COP',
        ticketsCount: 2,
        ticketNumbers: [1, 8],
        ticketPrice: 50000,
        totalFee: 100000,
        amountPaid: 100000,
        paymentStatus: 'paid',
        paymentHistory: [],
        logoReceived: false,
        adActive: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      };

      const adjusted = MerchantEntity.adjustTickets(initial, 2, [25, 3]);
      expect(adjusted.ticketsCount).toBe(4);
      expect(adjusted.ticketNumbers).toEqual([1, 3, 8, 25]);
      expect(adjusted.totalFee).toBe(200000);
      expect(adjusted.amountPaid).toBe(100000);
      expect(adjusted.paymentStatus).toBe('pending');
    });
  });

  describe('roundMoney', () => {
    it('debe redondear a enteros para COP (moneda única)', () => {
      expect(MerchantEntity.roundMoney(50000.75)).toBe(50001);
      expect(MerchantEntity.roundMoney(49999.2)).toBe(49999);
    });
  });
});
