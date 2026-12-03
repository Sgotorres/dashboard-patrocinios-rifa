import type { Merchant, PaymentMethod } from '../models/Merchant';
import type { IMerchantRepository } from '../repositories/IMerchantRepository';

export class RegisterPaymentUseCase {
  private merchantRepo: IMerchantRepository;

  constructor(merchantRepo: IMerchantRepository) {
    this.merchantRepo = merchantRepo;
  }

  async execute(
    merchantId: string,
    amount: number,
    note?: string,
    method: PaymentMethod = 'Efectivo'
  ): Promise<Merchant> {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('El monto del abono debe ser mayor a 0.');
    }
    return this.merchantRepo.addPayment(merchantId, amount, note, method);
  }
}
