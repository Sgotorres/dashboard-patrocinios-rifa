import type { Merchant } from '../models/Merchant';
import type { IMerchantRepository } from '../repositories/IMerchantRepository';
import type { IRaffleRepository } from '../repositories/IRaffleRepository';
import { validateTicketNumbersSelection } from '../validation/ticketDomainValidator';

export class AddTicketsUseCase {
  private readonly merchantRepo: IMerchantRepository;
  private readonly raffleRepo: IRaffleRepository;

  constructor(merchantRepo: IMerchantRepository, raffleRepo: IRaffleRepository) {
    this.merchantRepo = merchantRepo;
    this.raffleRepo = raffleRepo;
  }

  async execute(
    id: string,
    ticketsDelta: number,
    newTicketNumbers?: number[]
  ): Promise<Merchant> {
    if (!Number.isInteger(ticketsDelta) || ticketsDelta < 1) {
      throw new Error('Debes agregar al menos 1 espacio publicitario.');
    }

    const current = await this.merchantRepo.getById(id);
    if (!current) {
      throw new Error('Patrocinador no encontrado');
    }

    const allMerchants = await this.merchantRepo.getAll();
    // No excluir al comercio actual: los números nuevos tampoco pueden repetir los suyos propios
    const sortedNewNumbers = validateTicketNumbersSelection(
      newTicketNumbers,
      ticketsDelta,
      allMerchants
    );

    const updated = await this.merchantRepo.addTickets(id, ticketsDelta, sortedNewNumbers);
    await this.raffleRepo.adjustTicketsSold(ticketsDelta);
    return updated;
  }
}
