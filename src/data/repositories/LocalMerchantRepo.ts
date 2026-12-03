import { db } from '../../core/config/dbClient';
import { normalizeTicketNumbers } from '../../core/utils/ticketNumbers';
import { MerchantEntity } from '../../domain/entities/MerchantEntity';
import type {
  CreateMerchantDTO,
  Merchant,
  PaymentMethod,
  UpdateMerchantDTO,
} from '../../domain/models/Merchant';
import type { IMerchantRepository } from '../../domain/repositories/IMerchantRepository';

function normalizeMerchantRecord(raw: Merchant): Merchant {
  const ticketNumbers = Array.isArray(raw.ticketNumbers)
    ? normalizeTicketNumbers(raw.ticketNumbers)
    : [];
  const ticketsCount =
    ticketNumbers.length > 0 ? ticketNumbers.length : Math.max(1, raw.ticketsCount || 1);

  return {
    ...raw,
    currency: 'COP',
    ticketNumbers,
    ticketsCount,
    logoReceived:
      typeof raw.logoReceived === 'boolean' ? raw.logoReceived : Boolean(raw.logoUrl?.trim()),
    adActive: typeof raw.adActive === 'boolean' ? raw.adActive : false,
    paymentHistory: Array.isArray(raw.paymentHistory)
      ? raw.paymentHistory.map((p) => ({
          ...p,
          currency: 'COP',
          method: p.method || 'Efectivo',
        }))
      : [],
  };
}

export class LocalMerchantRepo implements IMerchantRepository {
  async getAll(): Promise<Merchant[]> {
    const list = await db.merchants.toArray();
    return list
      .map(normalizeMerchantRecord)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getById(id: string): Promise<Merchant | undefined> {
    const found = await db.merchants.get(id);
    return found ? normalizeMerchantRecord(found) : undefined;
  }

  async create(data: CreateMerchantDTO): Promise<Merchant> {
    const newMerchant = MerchantEntity.create(data);
    await db.merchants.add(newMerchant);
    return newMerchant;
  }

  async update(id: string, data: UpdateMerchantDTO): Promise<Merchant> {
    const raw = await db.merchants.get(id);
    if (!raw) throw new Error('Comercio no encontrado');
    const current = normalizeMerchantRecord(raw);

    const targetCurrency = 'COP' as const;
    const nextNumbers =
      data.ticketNumbers !== undefined
        ? normalizeTicketNumbers(data.ticketNumbers)
        : current.ticketNumbers;
    const tickets =
      data.ticketNumbers !== undefined
        ? nextNumbers.length
        : data.ticketsCount !== undefined
        ? Math.max(1, data.ticketsCount)
        : current.ticketsCount;

    const unitPrice =
      data.ticketPrice !== undefined
        ? MerchantEntity.roundMoney(Math.max(0, data.ticketPrice))
        : current.ticketPrice;
    const totalFee =
      data.totalFee !== undefined
        ? MerchantEntity.roundMoney(data.totalFee)
        : MerchantEntity.roundMoney(tickets * unitPrice);
    const rawPaid =
      data.amountPaid !== undefined
        ? MerchantEntity.roundMoney(data.amountPaid)
        : current.amountPaid;
    const { status, paid } = MerchantEntity.calculateStatus(
      totalFee,
      rawPaid,
      data.paymentStatus
    );

    const nextLogoUrl = data.logoUrl !== undefined ? data.logoUrl.trim() : current.logoUrl;
    const nextLogoReceived =
      data.logoReceived !== undefined
        ? data.logoReceived
        : current.logoReceived || Boolean(nextLogoUrl && !current.logoUrl);

    const updated: Merchant = {
      ...current,
      ...data,
      logoUrl: nextLogoUrl,
      currency: targetCurrency,
      ticketsCount: tickets,
      ticketNumbers: nextNumbers,
      ticketPrice: unitPrice,
      totalFee,
      amountPaid: paid,
      paymentStatus: status,
      logoReceived: nextLogoReceived,
      adActive: data.adActive !== undefined ? data.adActive : current.adActive,
      updatedAt: new Date().toISOString(),
    };

    await db.merchants.put(updated);
    return updated;
  }

  async markAsPaid(id: string, method: PaymentMethod = 'Efectivo'): Promise<Merchant> {
    const raw = await db.merchants.get(id);
    if (!raw) throw new Error('Comercio no encontrado');
    const current = normalizeMerchantRecord(raw);

    const updated = MerchantEntity.liquidate(current, undefined, method);
    await db.merchants.put(updated);
    return updated;
  }

  async addPayment(
    id: string,
    amount: number,
    note?: string,
    method: PaymentMethod = 'Efectivo'
  ): Promise<Merchant> {
    const raw = await db.merchants.get(id);
    if (!raw) throw new Error('Comercio no encontrado');
    const current = normalizeMerchantRecord(raw);

    const updated = MerchantEntity.applyPayment(current, amount, note, method);
    await db.merchants.put(updated);
    return updated;
  }

  async removePayment(id: string, paymentId: string): Promise<Merchant> {
    const raw = await db.merchants.get(id);
    if (!raw) throw new Error('Comercio no encontrado');
    const current = normalizeMerchantRecord(raw);

    const updated = MerchantEntity.removePayment(current, paymentId);
    await db.merchants.put(updated);
    return updated;
  }

  async addTickets(
    id: string,
    ticketsDelta: number,
    newTicketNumbers?: number[]
  ): Promise<Merchant> {
    const raw = await db.merchants.get(id);
    if (!raw) throw new Error('Comercio no encontrado');
    const current = normalizeMerchantRecord(raw);

    const updated = MerchantEntity.adjustTickets(current, ticketsDelta, newTicketNumbers);
    await db.merchants.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await db.merchants.delete(id);
  }

  async deleteAll(): Promise<void> {
    await db.merchants.clear();
  }
}
