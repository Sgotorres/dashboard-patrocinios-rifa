import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DEVICE_SALT = 'dashboard-patrocinios::device-id::v1';
const FALLBACK_FILE = 'device-fallback.id';

function formatDeviceHash(rawSeed: string): string {
  const digest = crypto
    .createHash('sha256')
    .update(`${DEVICE_SALT}:${rawSeed}`)
    .digest('hex')
    .toUpperCase();
  return `PAT-${digest.slice(0, 4)}-${digest.slice(4, 8)}-${digest.slice(8, 12)}`;
}

function readWindowsMachineGuid(): string | null {
  if (process.platform !== 'win32') return null;

  try {
    const output = execFileSync(
      'reg',
      ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'],
      {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 3000,
      }
    );

    const match = output.match(/MachineGuid\s+REG_SZ\s+([A-Za-z0-9-]+)/i);
    if (match?.[1]) {
      return match[1].trim().toLowerCase();
    }
  } catch {
    return null;
  }

  return null;
}

function readOrCreateFallbackSeed(userDataDir: string): string {
  const fallbackPath = path.join(userDataDir, FALLBACK_FILE);
  try {
    if (fs.existsSync(fallbackPath)) {
      const existing = fs.readFileSync(fallbackPath, 'utf8').trim();
      if (existing.length >= 16) {
        return existing;
      }
    }
  } catch {
    // Continuar con generación de respaldo
  }

  const generated = crypto.randomUUID();
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(fallbackPath, generated, { encoding: 'utf8', mode: 0o600 });
  } catch {
    // Si no es posible persistir, se devuelve la semilla en memoria
  }
  return generated;
}

/**
 * Obtiene un identificador estable del equipo (ej. PAT-XXXX-XXXX-XXXX) usando
 * el MachineGuid de Windows y un respaldo persistido en userData.
 */
export function getOrCreateDeviceId(userDataDir: string): string {
  const machineGuid = readWindowsMachineGuid();
  if (machineGuid) {
    return formatDeviceHash(`win:${machineGuid}`);
  }

  const fallbackSeed = readOrCreateFallbackSeed(userDataDir);
  return formatDeviceHash(`fallback:${fallbackSeed}`);
}
