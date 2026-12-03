export type CurrencyCode = 'COP';

/**
 * Formatea un monto en Pesos Colombianos (COP) sin decimales.
 */
export function formatMoney(amount: number = 0, showCode: boolean = false): string {
  const clean = isNaN(amount) ? 0 : amount;
  const num = Math.round(clean);
  const formatted = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(num);

  return showCode ? `${formatted} COP` : formatted;
}

/**
 * Formatea un valor numérico o cadena en vivo con separadores de miles para inputs editables en COP.
 * Ej: "50000" -> "50.000"
 */
export function formatEditableAmount(raw: string | number): string {
  const str = typeof raw === 'number' ? (Number.isFinite(raw) ? String(Math.round(raw)) : '') : raw;
  if (!str) return '';

  const digits = str.replace(/\D/g, '');
  if (!digits) return '';
  const cleaned = digits.replace(/^0+(?=\d)/, '');
  return cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Convierte un texto formateado con separadores de miles de vuelta a número entero COP.
 */
export function parseEditableAmount(formatted: string): number {
  if (!formatted) return 0;
  const digits = formatted.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
}
