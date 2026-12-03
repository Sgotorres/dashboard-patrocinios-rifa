import { create } from 'zustand';
import { toast } from 'sonner';
import {
  addTicketsUseCase,
  clearAllMerchantsUseCase,
  deleteMerchantUseCase,
  getAllMerchantsUseCase,
  markAsPaidUseCase,
  registerMerchantUseCase,
  registerPaymentUseCase,
  removePaymentUseCase,
  updateMerchantUseCase,
} from '../../core/di/container';
import { recordDataChange } from '../../core/utils/backupManager';
import { formatMoney } from '../../core/utils/currencyFormatter';
import type { SortOption } from '../../core/utils/merchantSorter';
import { toLocalDateKey } from '../../core/utils/ticketNumbers';
import {
  PAYMENT_METHODS,
  type CreateMerchantDTO,
  type Merchant,
  type PaymentMethod,
  type PaymentStatus,
  type UpdateMerchantDTO,
} from '../../domain/models/Merchant';
import { useRaffleStatsStore } from './useRaffleStatsStore';

export type FilterStatus = 'all' | PaymentStatus;
export type OperationalFilter = 'all' | 'no-logo' | 'inactive-ad' | 'paid-pending-ad';

export interface MerchantFinances {
  totalInvoiced: number;
  totalRaised: number;
  pendingReceivable: number;
  totalTicketsBought: number;
}

export interface CashboxSummary {
  totalTodayCOP: number;
  countToday: number;
  byMethod: Partial<Record<PaymentMethod, number>>;
}

export interface PaymentMethodCashboxItem {
  method: PaymentMethod;
  totalAccumulated: number;
  totalToday: number;
  countAccumulated: number;
  countToday: number;
}

export interface CashboxByMethodSummary {
  items: PaymentMethodCashboxItem[];
  totalAccumulatedCOP: number;
  totalTodayCOP: number;
  countAccumulated: number;
  countToday: number;
}

export interface MerchantsCounts {
  all: number;
  paid: number;
  pending: number;
  unpaid: number;
}

export interface OperationalCounts {
  all: number;
  noLogo: number;
  inactiveAd: number;
  paidPendingAd: number;
}

interface MerchantsState {
  merchants: Merchant[];
  loading: boolean;
  error: string | null;
  filter: FilterStatus;
  operationalFilter: OperationalFilter;
  search: string;
  sortBy: SortOption;

  // Actions
  loadMerchants: () => Promise<void>;
  createMerchant: (dto: CreateMerchantDTO) => Promise<Merchant>;
  updateMerchant: (id: string, dto: UpdateMerchantDTO) => Promise<Merchant>;
  markAsPaid: (id: string, method?: PaymentMethod) => Promise<Merchant>;
  addPayment: (id: string, amount: number, note?: string, method?: PaymentMethod) => Promise<Merchant>;
  removePayment: (id: string, paymentId: string) => Promise<Merchant>;
  addTickets: (id: string, delta: number, newTicketNumbers: number[]) => Promise<Merchant>;
  toggleMerchantChecklist: (id: string, field: 'logoReceived' | 'adActive') => Promise<void>;
  deleteMerchant: (id: string) => Promise<void>;
  clearAllMerchants: () => Promise<void>;
  setFilter: (filter: FilterStatus) => void;
  setOperationalFilter: (operationalFilter: OperationalFilter) => void;
  setSearch: (search: string) => void;
  setSortBy: (sortBy: SortOption) => void;
}

export const useMerchantsStore = create<MerchantsState>((set, get) => ({
  merchants: [],
  loading: true,
  error: null,
  filter: 'all',
  operationalFilter: 'all',
  search: '',
  sortBy: 'recent',

  loadMerchants: async () => {
    try {
      set({ loading: true, error: null });
      const data = await getAllMerchantsUseCase.execute();
      set({ merchants: data, loading: false });
      await useRaffleStatsStore.getState().loadStats();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al cargar los patrocinadores';
      set({ error: msg, loading: false });
      toast.error(msg);
    }
  },

  createMerchant: async (dto: CreateMerchantDTO) => {
    try {
      const created = await registerMerchantUseCase.execute(dto);
      set((state) => ({ merchants: [created, ...state.merchants] }));
      recordDataChange();
      await useRaffleStatsStore.getState().loadStats();
      toast.success(`Patrocinador "${created.name}" registrado con éxito`);
      return created;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al registrar el patrocinador';
      toast.error(msg);
      throw err;
    }
  },

  updateMerchant: async (id: string, dto: UpdateMerchantDTO) => {
    try {
      const updated = await updateMerchantUseCase.execute(id, dto);
      set((state) => ({
        merchants: state.merchants.map((m) => (m.id === id ? updated : m)),
      }));
      recordDataChange();
      await useRaffleStatsStore.getState().loadStats();
      toast.success(`Patrocinio "${updated.name}" actualizado`);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar el patrocinio';
      toast.error(msg);
      throw err;
    }
  },

  markAsPaid: async (id: string, method: PaymentMethod = 'Efectivo') => {
    try {
      const updated = await markAsPaidUseCase.execute(id, method);
      set((state) => ({
        merchants: state.merchants.map((m) => (m.id === id ? updated : m)),
      }));
      recordDataChange();
      toast.success(`Patrocinio "${updated.name}" marcado como pagado`);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al marcar como pagado';
      toast.error(msg);
      throw err;
    }
  },

  addPayment: async (id: string, amount: number, note?: string, method: PaymentMethod = 'Efectivo') => {
    try {
      const updated = await registerPaymentUseCase.execute(id, amount, note, method);
      set((state) => ({
        merchants: state.merchants.map((m) => (m.id === id ? updated : m)),
      }));
      recordDataChange();
      const formatted = formatMoney(amount);
      toast.success(`Abono de ${formatted} (${method}) registrado a "${updated.name}"`);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al registrar el abono';
      toast.error(msg);
      throw err;
    }
  },

  removePayment: async (id: string, paymentId: string) => {
    try {
      const updated = await removePaymentUseCase.execute(id, paymentId);
      set((state) => ({
        merchants: state.merchants.map((m) => (m.id === id ? updated : m)),
      }));
      recordDataChange();
      toast.success(`Abono anulado y saldo recalculado para "${updated.name}"`);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al anular el abono';
      toast.error(msg);
      throw err;
    }
  },

  addTickets: async (id: string, delta: number, newTicketNumbers: number[]) => {
    try {
      const updated = await addTicketsUseCase.execute(id, delta, newTicketNumbers);
      set((state) => ({
        merchants: state.merchants.map((m) => (m.id === id ? updated : m)),
      }));
      recordDataChange();
      await useRaffleStatsStore.getState().loadStats();
      toast.success(`Se agregaron ${delta} espacio(s) a "${updated.name}"`);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al agregar espacios';
      toast.error(msg);
      throw err;
    }
  },

  toggleMerchantChecklist: async (id: string, field: 'logoReceived' | 'adActive') => {
    const previous = get().merchants.find((m) => m.id === id);
    if (!previous) return;

    const nextValue = !previous[field];
    set((state) => ({
      merchants: state.merchants.map((m) =>
        m.id === id ? { ...m, [field]: nextValue, updatedAt: new Date().toISOString() } : m
      ),
    }));

    try {
      const updated = await updateMerchantUseCase.execute(id, { [field]: nextValue });
      set((state) => ({
        merchants: state.merchants.map((m) => (m.id === id ? updated : m)),
      }));
      recordDataChange();
      toast.success(
        field === 'logoReceived'
          ? nextValue
            ? `Logo recibido: ${updated.name}`
            : `Logo marcado como pendiente: ${updated.name}`
          : nextValue
          ? `Publicidad activa: ${updated.name}`
          : `Publicidad pausada: ${updated.name}`
      );
    } catch (err) {
      set((state) => ({
        merchants: state.merchants.map((m) => (m.id === id ? previous : m)),
      }));
      const msg = err instanceof Error ? err.message : 'No se pudo actualizar el estado operativo';
      toast.error(msg);
    }
  },

  deleteMerchant: async (id: string) => {
    try {
      const target = get().merchants.find((m) => m.id === id);
      await deleteMerchantUseCase.execute(id);
      set((state) => ({
        merchants: state.merchants.filter((m) => m.id !== id),
      }));
      recordDataChange();
      await useRaffleStatsStore.getState().loadStats();
      toast.success(`Patrocinador ${target ? `"${target.name}"` : ''} eliminado y números liberados`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar el patrocinador';
      toast.error(msg);
      throw err;
    }
  },

  clearAllMerchants: async () => {
    try {
      set({ loading: true, error: null });
      await clearAllMerchantsUseCase.execute();
      set({ merchants: [], loading: false });
      recordDataChange();
      await useRaffleStatsStore.getState().loadStats();
      toast.success('Todos los patrocinadores han sido eliminados');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar todos los patrocinadores';
      set({ error: msg, loading: false });
      toast.error(msg);
      throw err;
    }
  },

  setFilter: (filter) => set({ filter }),
  setOperationalFilter: (operationalFilter) => set({ operationalFilter }),
  setSearch: (search) => set({ search }),
  setSortBy: (sortBy) => set({ sortBy }),
}));

/**
 * Evalúa si un comercio cumple con el filtro operativo de pauta pendiente.
 */
export function matchesOperationalFilter(
  merchant: Merchant,
  operationalFilter: OperationalFilter
): boolean {
  if (operationalFilter === 'no-logo') return !merchant.logoReceived;
  if (operationalFilter === 'inactive-ad') return !merchant.adActive;
  if (operationalFilter === 'paid-pending-ad') {
    return merchant.paymentStatus === 'paid' && (!merchant.logoReceived || !merchant.adActive);
  }
  return true;
}

export function calculateOperationalCounts(merchants: Merchant[]): OperationalCounts {
  return merchants.reduce(
    (acc, m) => {
      acc.all += 1;
      if (!m.logoReceived) acc.noLogo += 1;
      if (!m.adActive) acc.inactiveAd += 1;
      if (m.paymentStatus === 'paid' && (!m.logoReceived || !m.adActive)) {
        acc.paidPendingAd += 1;
      }
      return acc;
    },
    { all: 0, noLogo: 0, inactiveAd: 0, paidPendingAd: 0 }
  );
}

/**
 * Selectores puros para cálculos derivados en COP
 */
export function calculateMerchantCounts(merchants: Merchant[]): MerchantsCounts {
  return merchants.reduce(
    (acc, m) => {
      acc[m.paymentStatus] += 1;
      acc.all += 1;
      return acc;
    },
    { all: 0, paid: 0, pending: 0, unpaid: 0 }
  );
}

export function calculateMerchantFinances(merchants: Merchant[]): MerchantFinances {
  const summary: MerchantFinances = {
    totalInvoiced: 0,
    totalRaised: 0,
    pendingReceivable: 0,
    totalTicketsBought: 0,
  };

  for (const m of merchants) {
    summary.totalInvoiced += Math.round(m.totalFee);
    summary.totalRaised += Math.round(m.amountPaid);
    summary.pendingReceivable += Math.round(Math.max(0, m.totalFee - m.amountPaid));
    summary.totalTicketsBought += m.ticketsCount;
  }

  return summary;
}

/**
 * Calcula `Cobrado Hoy` sumando exclusivamente los PaymentRecord en COP cuya fecha corresponda al día local actual.
 */
export function calculateCashboxToday(
  merchants: Merchant[],
  referenceDate: Date | string = new Date()
): CashboxSummary {
  const targetLocalDate = toLocalDateKey(referenceDate);
  let totalTodayCOP = 0;
  let countToday = 0;
  const byMethod: Partial<Record<PaymentMethod, number>> = {};

  for (const m of merchants) {
    if (!m.paymentHistory || !Array.isArray(m.paymentHistory)) continue;

    for (const p of m.paymentHistory) {
      if (!p.date) continue;
      const recordLocalDate = toLocalDateKey(p.date);
      if (recordLocalDate !== targetLocalDate) continue;

      totalTodayCOP += Math.round(p.amount || 0);
      countToday += 1;

      const method: PaymentMethod = p.method || 'Efectivo';
      byMethod[method] = (byMethod[method] || 0) + 1;
    }
  }

  return {
    totalTodayCOP: Math.round(totalTodayCOP),
    countToday,
    byMethod,
  };
}

/**
 * Calcula el arqueo/resumen de caja en COP desglosado por cada método de PAYMENT_METHODS,
 * diferenciando el total acumulado histórico y lo recaudado en el día local actual.
 */
export function calculateCashboxByMethod(
  merchants: Merchant[],
  referenceDate: Date | string = new Date()
): CashboxByMethodSummary {
  const targetLocalDate = toLocalDateKey(referenceDate);
  const map = new Map<PaymentMethod, PaymentMethodCashboxItem>();

  for (const method of PAYMENT_METHODS) {
    map.set(method, {
      method,
      totalAccumulated: 0,
      totalToday: 0,
      countAccumulated: 0,
      countToday: 0,
    });
  }

  let totalAccumulatedCOP = 0;
  let totalTodayCOP = 0;
  let countAccumulated = 0;
  let countToday = 0;

  for (const m of merchants) {
    if (!m.paymentHistory || !Array.isArray(m.paymentHistory)) continue;

    for (const p of m.paymentHistory) {
      const amount = Math.round(p.amount || 0);
      if (amount <= 0) continue;

      const method: PaymentMethod = PAYMENT_METHODS.includes(p.method as PaymentMethod)
        ? (p.method as PaymentMethod)
        : 'Otro';
      const entry = map.get(method)!;

      entry.totalAccumulated += amount;
      entry.countAccumulated += 1;
      totalAccumulatedCOP += amount;
      countAccumulated += 1;

      if (p.date && toLocalDateKey(p.date) === targetLocalDate) {
        entry.totalToday += amount;
        entry.countToday += 1;
        totalTodayCOP += amount;
        countToday += 1;
      }
    }
  }

  return {
    items: Array.from(map.values()),
    totalAccumulatedCOP,
    totalTodayCOP,
    countAccumulated,
    countToday,
  };
}
