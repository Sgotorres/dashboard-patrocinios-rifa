import { db } from '../config/dbClient';
import type { Merchant } from '../../domain/models/Merchant';
import type { RaffleStats } from '../../domain/models/RaffleStats';
import { MAX_RAFFLE_TICKETS, normalizeTicketNumbers } from './ticketNumbers';

export const BACKUP_LAST_AT_KEY = 'patrocinios_last_backup_at';
export const BACKUP_CHANGES_COUNT_KEY = 'patrocinios_changes_since_backup';
export const BACKUP_FIRST_UNBACKED_AT_KEY = 'patrocinios_first_unbacked_at';
export const BACKUP_STALE_DAYS = 7;
export const BACKUP_MAX_AGE_MS = BACKUP_STALE_DAYS * 24 * 60 * 60 * 1000;
export const BACKUP_MAX_CHANGES = 5;
export const BACKUP_STATUS_EVENT = 'patrocinios:backup-status-changed';

export interface BackupData {
  version: number;
  exportedAt: string;
  merchants: Merchant[];
  raffleStats: RaffleStats[];
}

export interface BackupStatus {
  lastBackupAt: string | null;
  changesSinceBackup: number;
  needsBackup: boolean;
  isOverdue7Days: boolean;
  daysSinceLastBackup: number | null;
  reason: 'ok' | 'changes' | 'stale';
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function emitBackupStatusChanged(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new Event(BACKUP_STATUS_EVENT));
  }
}

export function getBackupStatus(nowMs: number = Date.now()): BackupStatus {
  const storage = getStorage();
  if (!storage) {
    return {
      lastBackupAt: null,
      changesSinceBackup: 0,
      needsBackup: false,
      isOverdue7Days: false,
      daysSinceLastBackup: null,
      reason: 'ok',
    };
  }

  const lastBackupAt = storage.getItem(BACKUP_LAST_AT_KEY);
  const firstUnbackedAt = storage.getItem(BACKUP_FIRST_UNBACKED_AT_KEY);
  const rawChanges = storage.getItem(BACKUP_CHANGES_COUNT_KEY);
  const changesSinceBackup = Math.max(0, parseInt(rawChanges || '0', 10) || 0);

  let daysSinceLastBackup: number | null = null;
  if (lastBackupAt) {
    const parsedLast = Date.parse(lastBackupAt);
    if (Number.isFinite(parsedLast)) {
      daysSinceLastBackup = Math.max(
        0,
        Math.floor((nowMs - parsedLast) / (24 * 60 * 60 * 1000))
      );
    }
  }

  const referenceIso = lastBackupAt || firstUnbackedAt;
  let isOverdue7Days = false;
  if (referenceIso) {
    const parsedTime = Date.parse(referenceIso);
    if (Number.isFinite(parsedTime) && nowMs - parsedTime > BACKUP_MAX_AGE_MS) {
      isOverdue7Days = true;
    }
  }

  if (changesSinceBackup > BACKUP_MAX_CHANGES) {
    return {
      lastBackupAt,
      changesSinceBackup,
      needsBackup: true,
      isOverdue7Days,
      daysSinceLastBackup,
      reason: 'changes',
    };
  }

  if (isOverdue7Days) {
    return {
      lastBackupAt,
      changesSinceBackup,
      needsBackup: true,
      isOverdue7Days: true,
      daysSinceLastBackup,
      reason: 'stale',
    };
  }

  return {
    lastBackupAt,
    changesSinceBackup,
    needsBackup: false,
    isOverdue7Days: false,
    daysSinceLastBackup,
    reason: 'ok',
  };
}

export function recordDataChange(nowIso: string = new Date().toISOString()): BackupStatus {
  const storage = getStorage();
  if (storage) {
    const current = Math.max(0, parseInt(storage.getItem(BACKUP_CHANGES_COUNT_KEY) || '0', 10) || 0);
    storage.setItem(BACKUP_CHANGES_COUNT_KEY, String(current + 1));

    if (!storage.getItem(BACKUP_LAST_AT_KEY) && !storage.getItem(BACKUP_FIRST_UNBACKED_AT_KEY)) {
      storage.setItem(BACKUP_FIRST_UNBACKED_AT_KEY, nowIso);
    }
    emitBackupStatusChanged();
  }
  return getBackupStatus(Date.parse(nowIso) || Date.now());
}

export function markBackupCompleted(nowIso: string = new Date().toISOString()): BackupStatus {
  const storage = getStorage();
  if (storage) {
    storage.setItem(BACKUP_LAST_AT_KEY, nowIso);
    storage.setItem(BACKUP_CHANGES_COUNT_KEY, '0');
    storage.removeItem(BACKUP_FIRST_UNBACKED_AT_KEY);
    emitBackupStatusChanged();
  }
  return getBackupStatus(Date.parse(nowIso) || Date.now());
}

export async function exportDatabaseToJSON(): Promise<void> {
  const merchants = await db.merchants.toArray();
  const raffleStats = await db.raffleStats.toArray();

  const backup: BackupData = {
    version: 2,
    exportedAt: new Date().toISOString(),
    merchants,
    raffleStats,
  };

  const jsonString = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = `respaldo_patrocinios_${dateStr}.json`;

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  markBackupCompleted();
}

export async function importDatabaseFromJSON(
  file: File
): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    const text = await file.text();
    const data: Partial<BackupData> = JSON.parse(text);

    if (!data.merchants || !Array.isArray(data.merchants)) {
      throw new Error('El archivo no contiene un formato de respaldo válido de patrocinios.');
    }

    const normalizedMerchants: Merchant[] = data.merchants.map((m) => {
      const nums = Array.isArray(m.ticketNumbers) ? normalizeTicketNumbers(m.ticketNumbers) : [];
      return {
        ...m,
        currency: 'COP',
        ticketNumbers: nums,
        ticketsCount: nums.length > 0 ? nums.length : Math.max(1, m.ticketsCount || 1),
        logoReceived: typeof m.logoReceived === 'boolean' ? m.logoReceived : Boolean(m.logoUrl?.trim()),
        adActive: typeof m.adActive === 'boolean' ? m.adActive : false,
        paymentHistory: Array.isArray(m.paymentHistory)
          ? m.paymentHistory.map((p) => ({
              ...p,
              currency: 'COP',
              method: p.method || 'Efectivo',
            }))
          : [],
      };
    });

    const normalizedStats: RaffleStats[] | undefined =
      data.raffleStats && Array.isArray(data.raffleStats)
        ? data.raffleStats.map((s) => {
            const totalTickets =
              s.totalTickets === 1000 || s.totalTickets > MAX_RAFFLE_TICKETS
                ? MAX_RAFFLE_TICKETS
                : Math.max(1, s.totalTickets || MAX_RAFFLE_TICKETS);
            return {
              ...s,
              totalTickets,
              ticketsSold: Math.min(s.ticketsSold || 0, totalTickets),
              targetRevenue: totalTickets * (s.ticketPrice || 50000),
            };
          })
        : undefined;

    await db.transaction('rw', db.merchants, db.raffleStats, async () => {
      await db.merchants.clear();
      if (normalizedMerchants.length > 0) {
        await db.merchants.bulkAdd(normalizedMerchants);
      }

      if (normalizedStats && normalizedStats.length > 0) {
        await db.raffleStats.clear();
        await db.raffleStats.bulkAdd(normalizedStats);
      }
    });

    markBackupCompleted();
    return { success: true, count: normalizedMerchants.length };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error al procesar el archivo de respaldo.';
    return { success: false, count: 0, error: message };
  }
}
