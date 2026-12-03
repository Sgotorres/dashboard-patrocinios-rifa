import type {
  CreateMerchantDTO,
  Merchant,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
} from '../models/Merchant';
import { normalizeTicketNumbers } from '../../core/utils/ticketNumbers';

export class MerchantEntity {
  /**
   * Redondeo monetario seguro en Pesos Colombianos (COP, entero sin decimales).
   */
  static roundMoney(amount: number): number {
    return Math.round(amount);
  }

  /**
   * Determina el estado de pago del comercio en base al total y monto abonado.
   */
  static calculateStatus(
    totalFee: number,
    amountPaid: number,
    explicitStatus?: PaymentStatus
  ): { status: PaymentStatus; paid: number } {
    const cleanTotal = Math.max(0, totalFee);
    const cleanPaid = Math.max(0, amountPaid);

    if (explicitStatus === 'paid' || cleanPaid >= cleanTotal) {
      return { status: 'paid', paid: cleanTotal };
    }
    if (explicitStatus === 'unpaid' || cleanPaid <= 0) {
      return { status: 'unpaid', paid: 0 };
    }
    return { status: 'pending', paid: cleanPaid };
  }

  /**
   * Genera un nuevo objeto Merchant aplicando las reglas de negocio de creación (siempre en COP).
   */
  static create(data: CreateMerchantDTO): Merchant {
    const currency = 'COP' as const;
    const normalizedNumbers = Array.isArray(data.ticketNumbers)
      ? normalizeTicketNumbers(data.ticketNumbers)
      : [];
    const tickets =
      normalizedNumbers.length > 0
        ? normalizedNumbers.length
        : Math.max(1, data.ticketsCount || 1);

    const defaultPrice = 50000;
    const unitPrice = this.roundMoney(Math.max(0, data.ticketPrice ?? defaultPrice));
    const totalFee =
      data.totalFee !== undefined
        ? this.roundMoney(data.totalFee)
        : this.roundMoney(tickets * unitPrice);

    const { status, paid } = this.calculateStatus(
      totalFee,
      data.amountPaid || 0,
      data.paymentStatus
    );
    const now = new Date().toISOString();
    const method: PaymentMethod = data.initialMethod || 'Efectivo';

    const history: PaymentRecord[] = [];
    if (paid > 0) {
      history.push({
        id: crypto.randomUUID(),
        amount: paid,
        date: now,
        note:
          data.initialNote?.trim() ||
          (status === 'paid' ? 'Pago completo inicial' : 'Abono inicial al registrar patrocinio'),
        currency,
        method,
      });
    }

    const logoUrl = data.logoUrl?.trim() || '';

    return {
      id: crypto.randomUUID(),
      name: data.name.trim(),
      address: data.address.trim(),
      phone: data.phone.trim(),
      socialUrl: data.socialUrl?.trim() || '',
      logoUrl,
      currency,
      ticketsCount: tickets,
      ticketNumbers: normalizedNumbers,
      ticketPrice: unitPrice,
      totalFee,
      amountPaid: paid,
      paymentStatus: status,
      paymentHistory: history,
      logoReceived: data.logoReceived ?? Boolean(logoUrl),
      adActive: data.adActive ?? false,
      createdAt: now,
      updatedAt: now,
    };
  }

  /**
   * Registra un abono a cuenta en COP y genera el registro en el historial con método de pago.
   */
  static applyPayment(
    current: Merchant,
    rawAmount: number,
    note?: string,
    method: PaymentMethod = 'Efectivo'
  ): Merchant {
    const currency = 'COP' as const;
    const cleanAmount = this.roundMoney(Math.max(0, rawAmount));
    if (cleanAmount <= 0) return current;

    const remaining = this.roundMoney(Math.max(0, current.totalFee - current.amountPaid));
    const finalAmount = Math.min(remaining, cleanAmount);
    if (finalAmount <= 0) return current;

    const newPaid = this.roundMoney(current.amountPaid + finalAmount);
    const { status } = this.calculateStatus(current.totalFee, newPaid);

    const newRecord: PaymentRecord = {
      id: crypto.randomUUID(),
      amount: finalAmount,
      date: new Date().toISOString(),
      note: note?.trim() || 'Abono a cuenta',
      currency,
      method,
    };

    return {
      ...current,
      currency,
      amountPaid: newPaid,
      paymentStatus: status,
      paymentHistory: [newRecord, ...current.paymentHistory],
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Anula/elimina un abono puntual del historial recalculando amountPaid y paymentStatus.
   */
  static removePayment(current: Merchant, paymentId: string): Merchant {
    const exists = current.paymentHistory.some((p) => p.id === paymentId);
    if (!exists) {
      throw new Error('Registro de pago no encontrado en el historial.');
    }

    const nextHistory = current.paymentHistory.filter((p) => p.id !== paymentId);
    const recalculatedPaid = this.roundMoney(
      nextHistory.reduce((sum, p) => sum + Math.max(0, p.amount), 0)
    );
    const { status, paid } = this.calculateStatus(current.totalFee, recalculatedPaid);

    return {
      ...current,
      currency: 'COP',
      amountPaid: paid,
      paymentStatus: status,
      paymentHistory: nextHistory,
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Liquida completamente la deuda del comercio en COP.
   */
  static liquidate(
    current: Merchant,
    note?: string,
    method: PaymentMethod = 'Efectivo'
  ): Merchant {
    const currency = 'COP' as const;
    const remaining = this.roundMoney(Math.max(0, current.totalFee - current.amountPaid));
    const history = [...current.paymentHistory];

    if (remaining > 0) {
      history.unshift({
        id: crypto.randomUUID(),
        amount: remaining,
        date: new Date().toISOString(),
        note: note?.trim() || 'Liquidación total de saldo',
        currency,
        method,
      });
    }

    return {
      ...current,
      currency,
      amountPaid: current.totalFee,
      paymentStatus: 'paid',
      paymentHistory: history,
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Incrementa o reduce la cantidad de espacios del comercio recalculando la cuota y sincronizando ticketNumbers.
   */
  static adjustTickets(
    current: Merchant,
    ticketsDelta: number,
    addedTicketNumbers?: number[]
  ): Merchant {
    const existingNumbers = Array.isArray(current.ticketNumbers)
      ? normalizeTicketNumbers(current.ticketNumbers)
      : [];

    let nextNumbers = existingNumbers;
    let newTickets = Math.max(1, current.ticketsCount + ticketsDelta);

    if (Array.isArray(addedTicketNumbers) && addedTicketNumbers.length > 0) {
      nextNumbers = normalizeTicketNumbers([...existingNumbers, ...addedTicketNumbers]);
      newTickets = nextNumbers.length;
    } else if (ticketsDelta < 0 && existingNumbers.length > newTickets) {
      nextNumbers = existingNumbers.slice(0, newTickets);
      newTickets = nextNumbers.length;
    }

    const newTotalFee = this.roundMoney(newTickets * current.ticketPrice);
    const { status, paid } = this.calculateStatus(newTotalFee, current.amountPaid);

    return {
      ...current,
      currency: 'COP',
      ticketsCount: newTickets,
      ticketNumbers: nextNumbers,
      totalFee: newTotalFee,
      amountPaid: paid,
      paymentStatus: status,
      updatedAt: new Date().toISOString(),
    };
  }
}
