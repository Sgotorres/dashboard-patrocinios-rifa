import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const CLOCK_TOLERANCE_MS = 5 * 60 * 1000;
const CLOCK_FILE = 'license-clock.json';
const HMAC_DOMAIN = 'dashboard-patrocinios::clock-guard::v1';

interface StoredClockRecord {
  lastSeenAt: number;
  hmac: string;
}

export interface ClockCheckResult {
  ok: boolean;
  tampered: boolean;
  lastSeenAt: number;
}

function computeClockHmac(lastSeenAt: number, deviceId: string): string {
  const secret = crypto
    .createHash('sha256')
    .update(`${HMAC_DOMAIN}:${deviceId.trim().toUpperCase()}`)
    .digest();

  return crypto
    .createHmac('sha256', secret)
    .update(String(lastSeenAt))
    .digest('hex');
}

function timingSafeHexEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

/**
 * Verifica y actualiza `lastSeenAt` protegido con HMAC ligado al `deviceId`.
 * Si detecta un retroceso mayor a 5 minutos o alteración manual del archivo,
 * bloquea el modo TRIAL sin sobrescribir la marca temporal válida previa.
 */
export function checkAndUpdateTrialClock(
  userDataDir: string,
  deviceId: string,
  nowMs: number = Date.now()
): ClockCheckResult {
  const clockPath = path.join(userDataDir, CLOCK_FILE);

  let previousLastSeenAt: number | null = null;
  if (fs.existsSync(clockPath)) {
    try {
      const raw = fs.readFileSync(clockPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoredClockRecord>;
      if (
        typeof parsed.lastSeenAt !== 'number' ||
        !Number.isFinite(parsed.lastSeenAt) ||
        parsed.lastSeenAt <= 0 ||
        typeof parsed.hmac !== 'string'
      ) {
        return { ok: false, tampered: true, lastSeenAt: nowMs };
      }

      const expectedHmac = computeClockHmac(parsed.lastSeenAt, deviceId);
      if (!timingSafeHexEquals(parsed.hmac, expectedHmac)) {
        return { ok: false, tampered: true, lastSeenAt: parsed.lastSeenAt };
      }

      previousLastSeenAt = parsed.lastSeenAt;
    } catch {
      return { ok: false, tampered: true, lastSeenAt: nowMs };
    }
  }

  if (previousLastSeenAt !== null && nowMs < previousLastSeenAt - CLOCK_TOLERANCE_MS) {
    return { ok: false, tampered: true, lastSeenAt: previousLastSeenAt };
  }

  const nextLastSeenAt =
    previousLastSeenAt !== null ? Math.max(previousLastSeenAt, nowMs) : nowMs;
  const record: StoredClockRecord = {
    lastSeenAt: nextLastSeenAt,
    hmac: computeClockHmac(nextLastSeenAt, deviceId),
  };

  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(clockPath, JSON.stringify(record), 'utf8');
  } catch {
    // En caso de fallo de escritura puntual no bloqueamos al usuario válido
  }

  return { ok: true, tampered: false, lastSeenAt: nextLastSeenAt };
}
