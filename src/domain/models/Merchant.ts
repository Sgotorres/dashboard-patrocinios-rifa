export type PaymentStatus = 'unpaid' | 'pending' | 'paid';
export type CurrencyCode = 'COP';

export const PAYMENT_METHODS = [
  'Efectivo',
  'Transferencia',
  'Nequi',
  'Pago Móvil',
  'Otro',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string;
  note?: string;
  currency?: CurrencyCode;
  method?: PaymentMethod;
}

export interface Merchant {
  id: string;
  name: string;
  address: string;
  phone: string;
  socialUrl?: string; // Red social, usuario o link web
  logoUrl?: string;   // URL o base64 del logotipo
  currency: CurrencyCode; // Moneda única: 'COP' (Pesos Colombianos)
  ticketsCount: number; // Cantidad de espacios publicitarios (sincronizada con ticketNumbers.length)
  ticketNumbers: number[]; // Números asignados del tablero 00..99, ordenados ascendentemente
  ticketPrice: number;  // Precio unitario del espacio en COP
  totalFee: number;     // Total facturado en COP (ticketsCount * ticketPrice)
  amountPaid: number;   // Total abonado en COP
  paymentStatus: PaymentStatus; // 'unpaid' (Pendiente), 'pending' (Con abono), 'paid' (Pagado)
  paymentHistory: PaymentRecord[];
  logoReceived: boolean; // Checklist operativo: logotipo entregado
  adActive: boolean;     // Checklist operativo: pauta publicitaria activa
  createdAt: string;
  updatedAt: string;
}

export interface CreateMerchantDTO {
  name: string;
  address: string;
  phone: string;
  socialUrl?: string;
  logoUrl?: string;
  currency?: string; // Compatibilidad con datos antiguos; se normaliza a 'COP'
  ticketsCount: number;
  ticketNumbers?: number[];
  ticketPrice: number;
  totalFee?: number;
  amountPaid: number;
  paymentStatus?: PaymentStatus;
  initialNote?: string;
  initialMethod?: PaymentMethod;
  logoReceived?: boolean;
  adActive?: boolean;
}

export type UpdateMerchantDTO = Partial<CreateMerchantDTO>;
