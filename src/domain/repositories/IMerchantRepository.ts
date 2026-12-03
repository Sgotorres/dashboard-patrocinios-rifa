import type { CreateMerchantDTO, Merchant, PaymentMethod, UpdateMerchantDTO } from '../models/Merchant';

export interface IMerchantRepository {
  getAll(): Promise<Merchant[]>;
  getById(id: string): Promise<Merchant | undefined>;
  create(dto: CreateMerchantDTO): Promise<Merchant>;
  update(id: string, dto: UpdateMerchantDTO): Promise<Merchant>;
  markAsPaid(id: string, method?: PaymentMethod): Promise<Merchant>;
  addPayment(id: string, amount: number, note?: string, method?: PaymentMethod): Promise<Merchant>;
  removePayment(id: string, paymentId: string): Promise<Merchant>;
  addTickets(id: string, ticketsDelta: number, newTicketNumbers?: number[]): Promise<Merchant>;
  delete(id: string): Promise<void>;
  deleteAll(): Promise<void>;
}
