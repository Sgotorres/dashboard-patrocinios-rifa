import type { Merchant } from '../models/Merchant';
import type { IMerchantRepository } from '../repositories/IMerchantRepository';

/**
 * Caso de uso para anular/eliminar un registro puntual del historial de pagos,
 * recalculando automáticamente amountPaid y paymentStatus del comercio.
 */
export class RemovePaymentUseCase {
  private readonly merchantRepo: IMerchantRepository;

  constructor(merchantRepo: IMerchantRepository) {
    this.merchantRepo = merchantRepo;
  }

  async execute(merchantId: string, paymentId: string): Promise<Merchant> {
    if (!merchantId || !paymentId) {
      throw new Error('Identificadores inválidos para anular el abono.');
    }
    return this.merchantRepo.removePayment(merchantId, paymentId);
  }
}
