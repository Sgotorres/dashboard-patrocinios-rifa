import { MerchantEntity } from '../entities/MerchantEntity';
import type { Merchant, UpdateMerchantDTO } from '../models/Merchant';
import type { IMerchantRepository } from '../repositories/IMerchantRepository';
import type { IRaffleRepository } from '../repositories/IRaffleRepository';
import {
  validatePendingPaymentAmount,
  validateTicketNumbersSelection,
} from '../validation/ticketDomainValidator';

export class UpdateMerchantUseCase {
  private readonly merchantRepo: IMerchantRepository;
  private readonly raffleRepo: IRaffleRepository;

  constructor(merchantRepo: IMerchantRepository, raffleRepo: IRaffleRepository) {
    this.merchantRepo = merchantRepo;
    this.raffleRepo = raffleRepo;
  }

  async execute(id: string, dto: UpdateMerchantDTO): Promise<Merchant> {
    const current = await this.merchantRepo.getById(id);
    if (!current) {
      throw new Error('Patrocinador no encontrado');
    }

    const sanitizedDto: UpdateMerchantDTO = { ...dto };

    const isChangingTickets =
      dto.ticketNumbers !== undefined || dto.ticketsCount !== undefined;

    if (isChangingTickets) {
      const targetCount =
        dto.ticketsCount ??
        (dto.ticketNumbers ? dto.ticketNumbers.length : current.ticketsCount);
      const candidateNumbers = dto.ticketNumbers ?? current.ticketNumbers;
      const allMerchants = await this.merchantRepo.getAll();
      const sortedNumbers = validateTicketNumbersSelection(
        candidateNumbers,
        targetCount,
        allMerchants,
        id
      );
      sanitizedDto.ticketNumbers = sortedNumbers;
      sanitizedDto.ticketsCount = sortedNumbers.length;
    }

    sanitizedDto.currency = 'COP';
    const nextTickets = sanitizedDto.ticketsCount ?? current.ticketsCount;
    const nextPrice =
      sanitizedDto.ticketPrice !== undefined
        ? MerchantEntity.roundMoney(Math.max(0, sanitizedDto.ticketPrice))
        : current.ticketPrice;
    const nextTotalFee =
      sanitizedDto.totalFee !== undefined
        ? MerchantEntity.roundMoney(sanitizedDto.totalFee)
        : MerchantEntity.roundMoney(nextTickets * nextPrice);
    const nextPaid =
      sanitizedDto.amountPaid !== undefined
        ? MerchantEntity.roundMoney(sanitizedDto.amountPaid)
        : current.amountPaid;

    validatePendingPaymentAmount(sanitizedDto.paymentStatus, nextPaid, nextTotalFee);

    const updated = await this.merchantRepo.update(id, sanitizedDto);

    const diff = updated.ticketsCount - current.ticketsCount;
    if (diff !== 0) {
      await this.raffleRepo.adjustTicketsSold(diff);
    }

    return updated;
  }
}
