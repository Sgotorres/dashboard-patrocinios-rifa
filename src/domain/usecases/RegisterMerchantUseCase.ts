import { MerchantEntity } from '../entities/MerchantEntity';
import type { CreateMerchantDTO, Merchant } from '../models/Merchant';
import type { IMerchantRepository } from '../repositories/IMerchantRepository';
import type { IRaffleRepository } from '../repositories/IRaffleRepository';
import {
  validatePendingPaymentAmount,
  validateTicketNumbersSelection,
} from '../validation/ticketDomainValidator';

export class RegisterMerchantUseCase {
  private merchantRepo: IMerchantRepository;
  private raffleRepo: IRaffleRepository;

  constructor(merchantRepo: IMerchantRepository, raffleRepo: IRaffleRepository) {
    this.merchantRepo = merchantRepo;
    this.raffleRepo = raffleRepo;
  }

  async execute(dto: CreateMerchantDTO): Promise<Merchant> {
    const existingMerchants = await this.merchantRepo.getAll();
    const sortedNumbers = validateTicketNumbersSelection(
      dto.ticketNumbers,
      dto.ticketsCount,
      existingMerchants
    );

    const unitPrice = MerchantEntity.roundMoney(Math.max(0, dto.ticketPrice || 0));
    const totalFee =
      dto.totalFee !== undefined
        ? MerchantEntity.roundMoney(dto.totalFee)
        : MerchantEntity.roundMoney(dto.ticketsCount * unitPrice);

    validatePendingPaymentAmount(dto.paymentStatus, dto.amountPaid || 0, totalFee);

    const created = await this.merchantRepo.create({
      ...dto,
      currency: 'COP',
      ticketNumbers: sortedNumbers,
      ticketsCount: sortedNumbers.length,
    });
    await this.raffleRepo.adjustTicketsSold(created.ticketsCount);
    return created;
  }
}
