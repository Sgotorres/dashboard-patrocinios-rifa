import { z } from 'zod';
import { PAYMENT_METHODS } from '../models/Merchant';
import { MAX_RAFFLE_TICKETS } from '../../core/utils/ticketNumbers';

export const currencySchema = z
  .enum(['COP', 'USD'])
  .optional()
  .transform(() => 'COP' as const);

export const paymentStatusSchema = z.enum(['unpaid', 'pending', 'paid']);

export const paymentMethodSchema = z.enum(PAYMENT_METHODS);

export const ticketNumberSchema = z
  .number()
  .int('Cada número del tablero debe ser entero')
  .min(0, 'El número mínimo del tablero es 00')
  .max(MAX_RAFFLE_TICKETS - 1, 'El número máximo del tablero es 99');

export const ticketNumbersSchema = z
  .array(ticketNumberSchema)
  .min(1, 'Debes elegir al menos 1 número del tablero (00–99)')
  .max(MAX_RAFFLE_TICKETS, `No se pueden superar los ${MAX_RAFFLE_TICKETS} espacios del tablero`)
  .refine((nums) => new Set(nums).size === nums.length, {
    message: 'No puede haber números repetidos en la selección',
  });

export const createMerchantSchema = z
  .object({
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres'),
    address: z.string().trim().default(''),
    phone: z.string().trim().min(5, 'El teléfono debe tener al menos 5 dígitos'),
    socialUrl: z.string().trim().default(''),
    logoUrl: z.string().trim().default(''),
    currency: currencySchema,
    ticketsCount: z
      .number()
      .int('Debe ser un número entero')
      .min(1, 'Debe asignar al menos 1 espacio')
      .max(MAX_RAFFLE_TICKETS, `El máximo permitido es ${MAX_RAFFLE_TICKETS} espacios (00–99)`),
    ticketNumbers: ticketNumbersSchema,
    ticketPrice: z.number().min(0, 'El precio no puede ser negativo'),
    totalFee: z.number().min(0, 'La cuota total no puede ser negativa').optional(),
    amountPaid: z.number().min(0, 'El monto abonado no puede ser negativo').default(0),
    paymentStatus: paymentStatusSchema.optional(),
    initialNote: z.string().trim().optional(),
    initialPaymentNote: z.string().trim().optional(),
    initialMethod: paymentMethodSchema.default('Efectivo'),
    logoReceived: z.boolean().optional(),
    adActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.ticketNumbers.length !== data.ticketsCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ticketNumbers'],
        message: `Debes seleccionar exactamente ${data.ticketsCount} número(s) del tablero (actualmente ${data.ticketNumbers.length})`,
      });
    }

    const effectiveTotal =
      data.totalFee !== undefined ? data.totalFee : data.ticketsCount * data.ticketPrice;

    if (data.paymentStatus === 'pending') {
      if (!(data.amountPaid > 0 && data.amountPaid < effectiveTotal)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['amountPaid'],
          message:
            'En estado "Con abono", el monto abonado debe ser mayor a 0 y menor al total facturado',
        });
      }
    }
  });

export const updateMerchantSchema = z
  .object({
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').optional(),
    address: z.string().trim().optional(),
    phone: z.string().trim().min(5, 'El teléfono debe tener al menos 5 dígitos').optional(),
    socialUrl: z.string().trim().optional(),
    logoUrl: z.string().trim().optional(),
    currency: currencySchema.optional(),
    ticketsCount: z
      .number()
      .int()
      .min(1, 'Debe asignar al menos 1 espacio')
      .max(MAX_RAFFLE_TICKETS, `El máximo permitido es ${MAX_RAFFLE_TICKETS} espacios (00–99)`)
      .optional(),
    ticketNumbers: ticketNumbersSchema.optional(),
    ticketPrice: z.number().min(0, 'El precio no puede ser negativo').optional(),
    totalFee: z.number().min(0, 'La cuota total no puede ser negativa').optional(),
    amountPaid: z.number().min(0, 'El monto abonado no puede ser negativo').optional(),
    paymentStatus: paymentStatusSchema.optional(),
    logoReceived: z.boolean().optional(),
    adActive: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.ticketsCount !== undefined &&
      data.ticketNumbers !== undefined &&
      data.ticketNumbers.length !== data.ticketsCount
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ticketNumbers'],
        message: `La cantidad de números (${data.ticketNumbers.length}) debe coincidir con los espacios (${data.ticketsCount})`,
      });
    }
  });

export const paymentSchema = z.object({
  amount: z.number().positive('El monto del abono debe ser mayor a 0'),
  note: z.string().trim().optional(),
  method: paymentMethodSchema.default('Efectivo'),
});

export type CreateMerchantInput = z.infer<typeof createMerchantSchema>;
export type UpdateMerchantInput = z.infer<typeof updateMerchantSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
