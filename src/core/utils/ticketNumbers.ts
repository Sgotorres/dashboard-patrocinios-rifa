import type { Merchant } from '../../domain/models/Merchant';

export const MAX_RAFFLE_TICKETS = 100;
export const ALL_BOARD_NUMBERS: readonly number[] = Array.from(
  { length: MAX_RAFFLE_TICKETS },
  (_, index) => index
);

/**
 * Formatea un número de rifa (0..99) a 2 dígitos: 0 -> "00", 7 -> "07", 99 -> "99".
 */
export function formatTicketNumber(num: number): string {
  const safe = Math.max(0, Math.min(MAX_RAFFLE_TICKETS - 1, Math.trunc(num)));
  return String(safe).padStart(2, '0');
}

/**
 * Filtra enteros válidos 0..99, elimina duplicados y ordena ascendentemente.
 */
export function normalizeTicketNumbers(numbers: number[]): number[] {
  const unique = new Set<number>();
  for (const raw of numbers) {
    if (Number.isInteger(raw) && raw >= 0 && raw < MAX_RAFFLE_TICKETS) {
      unique.add(raw);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Formatea una lista de números asignados ordenados ascendentemente ("00, 05, 14").
 */
export function formatTicketList(numbers: number[]): string {
  return normalizeTicketNumbers(numbers).map(formatTicketNumber).join(', ');
}

/**
 * Construye un mapa número -> comercio dueño, excluyendo opcionalmente un comercio (ej. al editar).
 */
export function getOccupiedTicketMap(
  merchants: Merchant[],
  excludeMerchantId?: string
): Map<number, Merchant> {
  const map = new Map<number, Merchant>();
  for (const merchant of merchants) {
    if (excludeMerchantId && merchant.id === excludeMerchantId) continue;
    const nums = Array.isArray(merchant.ticketNumbers) ? merchant.ticketNumbers : [];
    for (const n of nums) {
      if (Number.isInteger(n) && n >= 0 && n < MAX_RAFFLE_TICKETS && !map.has(n)) {
        map.set(n, merchant);
      }
    }
  }
  return map;
}

/**
 * Retorna los números disponibles (0..99) que no están asignados a ningún comercio.
 */
export function getAvailableTicketNumbers(
  merchants: Merchant[],
  excludeMerchantId?: string
): number[] {
  const occupied = getOccupiedTicketMap(merchants, excludeMerchantId);
  return ALL_BOARD_NUMBERS.filter((n) => !occupied.has(n));
}

/**
 * Selecciona `count` números libres al azar (Fisher-Yates) y los retorna ordenados ascendentemente.
 */
export function pickRandomTicketNumbers(available: number[], count: number): number[] {
  if (count <= 0 || available.length === 0) return [];
  const pool = [...available];
  const target = Math.min(count, pool.length);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, target).sort((a, b) => a - b);
}

/**
 * Recorta el array de números seleccionados cuando el usuario reduce la cantidad de espacios.
 */
export function trimTicketSelectionToLimit(selectedNumbers: number[], targetCount: number): number[] {
  const safeLimit = Math.max(1, Math.min(MAX_RAFFLE_TICKETS, Math.trunc(targetCount)));
  const normalized = normalizeTicketNumbers(selectedNumbers);
  return normalized.length > safeLimit ? normalized.slice(0, safeLimit) : normalized;
}

/**
 * Alterna la selección de un número libre y sincroniza el contador de espacios al alza
 * si el usuario marca más números de los indicados actualmente (sin superar el disponible).
 */
export function toggleTicketSelectionWithSync(
  selectedNumbers: number[],
  num: number,
  targetCount: number,
  maxAvailable: number
): { nextNumbers: number[]; nextTargetCount: number } {
  const normalized = normalizeTicketNumbers(selectedNumbers);
  const safeTarget = Math.max(1, Math.trunc(targetCount));

  if (normalized.includes(num)) {
    return {
      nextNumbers: normalized.filter((n) => n !== num),
      nextTargetCount: safeTarget,
    };
  }

  if (normalized.length >= maxAvailable) {
    return {
      nextNumbers: normalized,
      nextTargetCount: safeTarget,
    };
  }

  const nextNumbers = normalizeTicketNumbers([...normalized, num]);
  const nextTargetCount = Math.max(safeTarget, nextNumbers.length);
  return { nextNumbers, nextTargetCount };
}

/**
 * Convierte un Date o string ISO/fecha a clave YYYY-MM-DD en zona horaria local.
 */
export function toLocalDateKey(dateInput: Date | string): string {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
