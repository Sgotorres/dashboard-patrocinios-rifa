import type { Merchant, PaymentMethod } from '../../domain/models/Merchant';
import { formatMoney } from './currencyFormatter';
import { formatTicketList, formatTicketNumber } from './ticketNumbers';

const VE_MOBILE_LOCAL_REGEX = /^0(414|424|412|416|426)\d{7}$/;

/**
 * Normaliza un número telefónico para enlaces wa.me/<numero>.
 * - Elimina caracteres no numéricos y prefijo '00'.
 * - Corrige prefijo venezolano duplicado `5804...` -> `584...` (elimina el '0' tras '58').
 * - Convierte líneas locales venezolanas de 11 dígitos (`0414`, `0424`, `0412`, `0416`, `0426`) a `58...`.
 * - Antepone código de país por defecto (`57`) si tiene 10 dígitos locales colombianos.
 */
export function normalizeWhatsAppPhone(rawPhone: string, defaultCountryCode: string = '57'): string {
  if (!rawPhone) return '';
  let digits = rawPhone.replace(/[^0-9]/g, '');
  if (!digits) return '';

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Teléfonos venezolanos con código 58 + 0 local (ej. +58 04149741709 -> 584149741709)
  if (digits.startsWith('5804') && digits.length >= 12) {
    digits = `58${digits.slice(3)}`;
  }

  // Teléfonos locales venezolanos de 11 dígitos (0414, 0424, 0412, 0416, 0426)
  if (digits.length === 11 && VE_MOBILE_LOCAL_REGEX.test(digits)) {
    digits = `58${digits.slice(1)}`;
  }

  // Números móviles colombianos locales de 10 dígitos (ej. 3101234567) -> 573101234567
  if (digits.length === 10 && defaultCountryCode) {
    digits = `${defaultCountryCode}${digits}`;
  }

  return digits.length >= 7 ? digits : '';
}

/**
 * Construye una URL oficial de WhatsApp (https://wa.me/...) con el mensaje codificado.
 */
export function buildWhatsAppUrl(rawPhone: string, message: string): string {
  const normalized = normalizeWhatsAppPhone(rawPhone);
  if (!normalized) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export interface ReceiptMessageParams {
  merchant: Merchant;
  campaignName?: string;
  paymentAmount?: number;
  paymentMethod?: PaymentMethod;
  paymentDate?: string;
}

/**
 * Genera el mensaje prearmado del comprobante digital en COP para enviar por WhatsApp.
 */
export function buildPaymentReceiptMessage({
  merchant,
  campaignName = 'Control de Patrocinios & Rifa',
  paymentAmount,
  paymentMethod,
  paymentDate,
}: ReceiptMessageParams): string {
  const remaining = Math.max(0, merchant.totalFee - merchant.amountPaid);
  const ticketsLabel = merchant.ticketNumbers?.length
    ? formatTicketList(merchant.ticketNumbers)
    : `${merchant.ticketsCount} espacio(s)`;

  const dateObj = paymentDate ? new Date(paymentDate) : new Date();
  const formattedDate = dateObj.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const lines = [
    `*${campaignName}*`,
    `Comprobante de Patrocinio`,
    ``,
    `Comercio: *${merchant.name}*`,
    `Números asignados (00–99): *${ticketsLabel}*`,
    `Total pautado: ${formatMoney(merchant.totalFee, true)}`,
  ];

  if (paymentAmount !== undefined && paymentAmount > 0) {
    lines.push(
      `Pago registrado hoy: *${formatMoney(paymentAmount, true)}*${
        paymentMethod ? ` (${paymentMethod})` : ''
      }`
    );
  }

  lines.push(
    `Total abonado: ${formatMoney(merchant.amountPaid, true)}`,
    `Saldo pendiente: *${formatMoney(remaining, true)}*`,
    `Fecha: ${formattedDate}`,
    ``,
    remaining <= 0
      ? `Su patrocinio está 100% al día. ¡Muchas gracias por su apoyo!`
      : `Gracias por su abono. Quedamos atentos para el saldo restante.`
  );

  return lines.join('\n');
}

/**
 * Genera el mensaje de recordatorio de saldo pendiente en COP para cobranza por WhatsApp.
 */
export function buildDebtReminderMessage(
  merchant: Merchant,
  campaignName: string = 'Control de Patrocinios & Rifa'
): string {
  const remaining = Math.max(0, merchant.totalFee - merchant.amountPaid);
  const ticketsLabel = merchant.ticketNumbers?.length
    ? formatTicketList(merchant.ticketNumbers)
    : `${merchant.ticketsCount} espacio(s)`;

  return [
    `Hola *${merchant.name}*, le saludamos de *${campaignName}*.`,
    ``,
    `Le recordamos amablemente el estado de su patrocinio:`,
    `• Números reservados: *${ticketsLabel}*`,
    `• Total pactado: ${formatMoney(merchant.totalFee, true)}`,
    `• Abonado: ${formatMoney(merchant.amountPaid, true)}`,
    `• Saldo pendiente: *${formatMoney(remaining, true)}*`,
    ``,
    `Quedamos atentos para coordinar su pago. ¡Muchas gracias por su apoyo!`,
  ].join('\n');
}

/**
 * Genera el mensaje de notificación oficial para el ganador del sorteo por WhatsApp.
 */
export function buildWinnerNotificationMessage(
  merchant: Merchant,
  winningNumber: number,
  campaignName: string = 'Control de Patrocinios & Rifa'
): string {
  const formattedNumber = formatTicketNumber(winningNumber);
  const remaining = Math.max(0, merchant.totalFee - merchant.amountPaid);

  const lines = [
    `¡Felicitaciones *${merchant.name}*!`,
    ``,
    `Su número *${formattedNumber}* resultó ganador en el sorteo de *${campaignName}*.`,
  ];

  if (remaining <= 0) {
    lines.push(`Estado de su patrocinio: *SOLVENTE (Pagado al 100%)*.`);
    lines.push(`Pronto nos pondremos en contacto para coordinar la entrega de su premio.`);
  } else {
    lines.push(
      `Nota: Su patrocinio registra un saldo pendiente de *${formatMoney(remaining, true)}*. Contáctenos para coordinar el cierre y la entrega.`
    );
  }

  return lines.join('\n');
}
