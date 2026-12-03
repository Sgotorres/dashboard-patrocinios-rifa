import { describe, it, expect, vi } from 'vitest';
import { RegisterMerchantUseCase } from '../RegisterMerchantUseCase';
import { UpdateMerchantUseCase } from '../UpdateMerchantUseCase';
import { DeleteMerchantUseCase } from '../DeleteMerchantUseCase';
import { ClearAllMerchantsUseCase } from '../ClearAllMerchantsUseCase';
import { AddTicketsUseCase } from '../AddTicketsUseCase';
import { RemovePaymentUseCase } from '../RemovePaymentUseCase';
import { MerchantEntity } from '../../entities/MerchantEntity';
import type { IMerchantRepository } from '../../repositories/IMerchantRepository';
import type { IRaffleRepository } from '../../repositories/IRaffleRepository';
import type { CreateMerchantDTO, Merchant, UpdateMerchantDTO } from '../../models/Merchant';

function createInMemoryMerchantRepo(initial: Merchant[] = []): IMerchantRepository {
  let store = [...initial];
  return {
    getAll: vi.fn(async () => [...store]),
    getById: vi.fn(async (id: string) => store.find((m) => m.id === id)),
    create: vi.fn(async (dto: CreateMerchantDTO) => {
      const created = MerchantEntity.create(dto);
      store.unshift(created);
      return created;
    }),
    update: vi.fn(async (id: string, dto: UpdateMerchantDTO) => {
      const idx = store.findIndex((m) => m.id === id);
      if (idx === -1) throw new Error('Comercio no encontrado');
      const updated: Merchant = {
        ...store[idx],
        ...dto,
        currency: 'COP',
        ticketsCount: dto.ticketNumbers ? dto.ticketNumbers.length : dto.ticketsCount ?? store[idx].ticketsCount,
      };
      store[idx] = updated;
      return updated;
    }),
    markAsPaid: vi.fn(),
    addPayment: vi.fn(),
    removePayment: vi.fn(async (id: string, paymentId: string) => {
      const idx = store.findIndex((m) => m.id === id);
      if (idx === -1) throw new Error('Comercio no encontrado');
      const updated = MerchantEntity.removePayment(store[idx], paymentId);
      store[idx] = updated;
      return updated;
    }),
    addTickets: vi.fn(async (id: string, delta: number, newTicketNumbers?: number[]) => {
      const idx = store.findIndex((m) => m.id === id);
      if (idx === -1) throw new Error('Comercio no encontrado');
      const updated = MerchantEntity.adjustTickets(store[idx], delta, newTicketNumbers);
      store[idx] = updated;
      return updated;
    }),
    delete: vi.fn(async (id: string) => {
      store = store.filter((m) => m.id !== id);
    }),
    deleteAll: vi.fn(async () => {
      store = [];
    }),
  };
}

function createMockRaffleRepo(): IRaffleRepository {
  return {
    getStats: vi.fn().mockResolvedValue({ totalTickets: 100, ticketsSold: 0 }),
    updateStats: vi.fn(),
    adjustTicketsSold: vi.fn(),
    recalculateSoldFromMerchants: vi.fn(),
  };
}

describe('Domain Use Cases - Reglas de 100 espacios, no duplicidad y liberación', () => {
  const existingMerchant: Merchant = {
    id: 'm100',
    name: 'Panadería Central',
    address: 'Av. 1',
    phone: '3001234567',
    currency: 'COP',
    ticketsCount: 3,
    ticketNumbers: [0, 1, 2],
    ticketPrice: 50000,
    totalFee: 150000,
    amountPaid: 0,
    paymentStatus: 'unpaid',
    paymentHistory: [],
    logoReceived: false,
    adActive: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  it('RegisterMerchantUseCase debe registrar el comercio con sus números y sumar boletos', async () => {
    const merchantRepo = createInMemoryMerchantRepo([existingMerchant]);
    const raffleRepo = createMockRaffleRepo();
    const useCase = new RegisterMerchantUseCase(merchantRepo, raffleRepo);

    const result = await useCase.execute({
      name: 'Café del Parque',
      address: 'Av. 2',
      phone: '3009998877',
      currency: 'COP',
      ticketsCount: 2,
      ticketNumbers: [10, 11],
      ticketPrice: 50000,
      amountPaid: 0,
    });

    expect(result.ticketNumbers).toEqual([10, 11]);
    expect(raffleRepo.adjustTicketsSold).toHaveBeenCalledWith(2);
  });

  it('RegisterMerchantUseCase debe rechazar números ya ocupados por otro comercio', async () => {
    const merchantRepo = createInMemoryMerchantRepo([existingMerchant]);
    const raffleRepo = createMockRaffleRepo();
    const useCase = new RegisterMerchantUseCase(merchantRepo, raffleRepo);

    await expect(
      useCase.execute({
        name: 'Comercio Repetido',
        address: 'Calle 5',
        phone: '3005556677',
        currency: 'COP',
        ticketsCount: 2,
        ticketNumbers: [2, 15], // 02 ya pertenece a Panadería Central
        ticketPrice: 50000,
        amountPaid: 0,
      })
    ).rejects.toThrow(/ocupados/i);
  });

  it('RegisterMerchantUseCase debe rechazar estado pending si amountPaid <= 0 o >= totalFee', async () => {
    const merchantRepo = createInMemoryMerchantRepo();
    const raffleRepo = createMockRaffleRepo();
    const useCase = new RegisterMerchantUseCase(merchantRepo, raffleRepo);

    await expect(
      useCase.execute({
        name: 'Comercio Abono Inválido',
        address: 'Calle 6',
        phone: '3005556677',
        currency: 'COP',
        ticketsCount: 2,
        ticketNumbers: [20, 21],
        ticketPrice: 50000,
        amountPaid: 100000,
        paymentStatus: 'pending',
      })
    ).rejects.toThrow(/Con abono/i);
  });

  it('UpdateMerchantUseCase debe rechazar colisión con otro comercio y sincronizar delta', async () => {
    const secondMerchant: Merchant = {
      ...existingMerchant,
      id: 'm200',
      name: 'Ferretería Sur',
      ticketsCount: 2,
      ticketNumbers: [20, 21],
      totalFee: 100000,
    };
    const merchantRepo = createInMemoryMerchantRepo([existingMerchant, secondMerchant]);
    const raffleRepo = createMockRaffleRepo();
    const useCase = new UpdateMerchantUseCase(merchantRepo, raffleRepo);

    // Colisión con m200
    await expect(
      useCase.execute('m100', { ticketsCount: 3, ticketNumbers: [0, 1, 20] })
    ).rejects.toThrow(/ocupados/i);

    // Actualización válida agregando número libre
    const updated = await useCase.execute('m100', {
      ticketsCount: 4,
      ticketNumbers: [0, 1, 2, 50],
    });
    expect(updated.ticketsCount).toBe(4);
    expect(raffleRepo.adjustTicketsSold).toHaveBeenCalledWith(1);
  });

  it('DeleteMerchantUseCase debe eliminar el comercio, restar espacios y liberar sus números inmediatamente', async () => {
    const merchantRepo = createInMemoryMerchantRepo([existingMerchant]);
    const raffleRepo = createMockRaffleRepo();
    const deleteUseCase = new DeleteMerchantUseCase(merchantRepo, raffleRepo);
    const registerUseCase = new RegisterMerchantUseCase(merchantRepo, raffleRepo);

    await deleteUseCase.execute('m100');
    expect(raffleRepo.adjustTicketsSold).toHaveBeenCalledWith(-3);

    // Los números 0, 1, 2 ahora deben estar libres para un nuevo patrocinador
    const reused = await registerUseCase.execute({
      name: 'Nuevo Patrocinador',
      address: 'Calle 9',
      phone: '3112223344',
      currency: 'COP',
      ticketsCount: 2,
      ticketNumbers: [0, 2],
      ticketPrice: 50000,
      amountPaid: 0,
    });
    expect(reused.ticketNumbers).toEqual([0, 2]);
  });

  it('AddTicketsUseCase debe agregar nuevos números libres y rechazar números ya ocupados', async () => {
    const merchantRepo = createInMemoryMerchantRepo([existingMerchant]);
    const raffleRepo = createMockRaffleRepo();
    const useCase = new AddTicketsUseCase(merchantRepo, raffleRepo);

    await expect(useCase.execute('m100', 1, [1])).rejects.toThrow(/ocupados/i);

    const updated = await useCase.execute('m100', 2, [30, 31]);
    expect(updated.ticketsCount).toBe(5);
    expect(updated.ticketNumbers).toEqual([0, 1, 2, 30, 31]);
    expect(raffleRepo.adjustTicketsSold).toHaveBeenCalledWith(2);
  });

  it('ClearAllMerchantsUseCase debe vaciar los comercios y reiniciar boletos vendidos a 0', async () => {
    const merchantRepo = createInMemoryMerchantRepo([existingMerchant]);
    const raffleRepo = createMockRaffleRepo();

    const useCase = new ClearAllMerchantsUseCase(merchantRepo, raffleRepo);
    await useCase.execute();

    expect(merchantRepo.deleteAll).toHaveBeenCalled();
    expect(raffleRepo.updateStats).toHaveBeenCalledWith({ ticketsSold: 0 });
  });

  it('RemovePaymentUseCase debe anular un abono puntual y recalcular saldo y estado', async () => {
    const paidMerchant: Merchant = {
      ...existingMerchant,
      totalFee: 150000,
      amountPaid: 150000,
      paymentStatus: 'paid',
      paymentHistory: [
        { id: 'pay-2', amount: 100000, date: '2026-01-02T00:00:00.000Z', method: 'Nequi' },
        { id: 'pay-1', amount: 50000, date: '2026-01-01T00:00:00.000Z', method: 'Efectivo' },
      ],
    };
    const merchantRepo = createInMemoryMerchantRepo([paidMerchant]);
    const useCase = new RemovePaymentUseCase(merchantRepo);

    const updated = await useCase.execute('m100', 'pay-2');
    expect(updated.amountPaid).toBe(50000);
    expect(updated.paymentStatus).toBe('pending');
    expect(updated.paymentHistory).toHaveLength(1);
    expect(updated.paymentHistory[0].id).toBe('pay-1');
  });
});
