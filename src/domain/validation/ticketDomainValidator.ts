import type { Merchant, PaymentStatus } from '../models/Merchant';
import {
  formatTicketNumber,
  getOccupiedTicketMap,
  MAX_RAFFLE_TICKETS,
} from '../../core/utils/ticketNumbers';

/**
 * Valida que los números de rifa elegidos (00..99) sean válidos, sin duplicados,
 * coincidan exactamente con `expectedCount` y no estén ocupados por otro comercio.
 * Retorna los números ordenados ascendentemente.
 */
export function validateTicketNumbersSelection(
  ticketNumbers: number[] | undefined,
  expectedCount: number,
  allMerchants: Merchant[],
  excludeMerchantId?: string
): number[] {
  if (!Number.isInteger(expectedCount) || expectedCount < 1 || expectedCount > MAX_RAFFLE_TICKETS) {
    throw new Error(`La cantidad de espacios debe estar entre 1 y ${MAX_RAFFLE_TICKETS}.`);
  }

  if (!Array.isArray(ticketNumbers)) {
    throw new Error(`Debes seleccionar exactamente ${expectedCount} número(s) del tablero (00–99).`);
  }

  const seen = new Set<number>();
  for (const n of ticketNumbers) {
    if (!Number.isInteger(n) || n < 0 || n >= MAX_RAFFLE_TICKETS) {
      throw new Error(`Número de rifa inválido: ${String(n)}. Solo se permiten números del 00 al 99.`);
    }
    if (seen.has(n)) {
      throw new Error(`El número ${formatTicketNumber(n)} está repetido en tu selección.`);
    }
    seen.add(n);
  }

  if (seen.size !== expectedCount) {
    throw new Error(
      `La cantidad de números seleccionados (${seen.size}) debe ser igual a la cantidad de espacios (${expectedCount}).`
    );
  }

  const occupiedMap = getOccupiedTicketMap(allMerchants, excludeMerchantId);
  const conflicts: string[] = [];
  for (const n of seen) {
    const owner = occupiedMap.get(n);
    if (owner) {
      conflicts.push(`${formatTicketNumber(n)} (${owner.name})`);
    }
  }

  if (conflicts.length > 0) {
    throw new Error(
      `Los siguientes números ya están ocupados por otro patrocinador: ${conflicts.join(', ')}.`
    );
  }

  return Array.from(seen).sort((a, b) => a - b);
}

/**
 * Valida la regla de negocio para el estado 'pending' (Con abono):
 * 0 < amountPaid < totalFee.
 */
export function validatePendingPaymentAmount(
  status: PaymentStatus | undefined,
  amountPaid: number,
  totalFee: number
): void {
  if (status === 'pending') {
    if (!(amountPaid > 0 && amountPaid < totalFee)) {
      throw new Error(
        'Para el estado "Con abono", el monto abonado debe ser mayor a 0 y menor que el total pactado.'
      );
    }
  }
}
