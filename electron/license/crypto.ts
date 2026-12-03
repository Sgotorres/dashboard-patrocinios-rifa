import crypto from 'node:crypto';
import type { LicensePayload } from './types';

export const LICENSE_TOKEN_PREFIX = 'PATLIC-';
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export type TokenVerificationResult =
  | { ok: true; payload: LicensePayload }
  | {
      ok: false;
      code: 'INVALID_KEY' | 'DEVICE_MISMATCH';
      error: string;
    };

export function normalizeDeviceId(deviceId: string): string {
  return deviceId.trim().toUpperCase();
}

export function isValidIsoCalendarDate(dateStr: string): boolean {
  if (!ISO_DATE_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function sanitizeTokenInput(rawToken: string): string {
  return rawToken.replace(/\s+/g, '').trim();
}

export function signLicenseToken(payload: LicensePayload, privateKeyPem: string): string {
  const normalizedPayload: LicensePayload = {
    ...payload,
    v: 1,
    deviceId: normalizeDeviceId(payload.deviceId),
  };
  const payloadB64 = Buffer.from(JSON.stringify(normalizedPayload), 'utf8').toString('base64url');
  const signature = crypto.sign(null, Buffer.from(payloadB64, 'utf8'), privateKeyPem);
  return `${LICENSE_TOKEN_PREFIX}${payloadB64}.${signature.toString('base64url')}`;
}

export function verifyLicenseToken(
  rawToken: string,
  expectedDeviceId: string,
  publicKeyPem: string
): TokenVerificationResult {
  const cleanToken = sanitizeTokenInput(rawToken);

  if (!cleanToken.startsWith(LICENSE_TOKEN_PREFIX)) {
    return {
      ok: false,
      code: 'INVALID_KEY',
      error: 'Formato de clave inválido. Debe iniciar con PATLIC-.',
    };
  }

  if (!publicKeyPem || !publicKeyPem.includes('BEGIN PUBLIC KEY')) {
    return {
      ok: false,
      code: 'INVALID_KEY',
      error: 'La clave pública de verificación no está configurada en esta compilación.',
    };
  }

  const body = cleanToken.slice(LICENSE_TOKEN_PREFIX.length);
  const parts = body.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      ok: false,
      code: 'INVALID_KEY',
      error: 'La clave de licencia está incompleta o mal formada.',
    };
  }

  const [payloadB64, signatureB64] = parts;

  let signatureValid = false;
  try {
    const sigBuffer = Buffer.from(signatureB64, 'base64url');
    signatureValid = crypto.verify(
      null,
      Buffer.from(payloadB64, 'utf8'),
      publicKeyPem,
      sigBuffer
    );
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return {
      ok: false,
      code: 'INVALID_KEY',
      error: 'Firma criptográfica inválida. Verifica que copiaste la clave completa.',
    };
  }

  let parsed: unknown;
  try {
    const jsonText = Buffer.from(payloadB64, 'base64url').toString('utf8');
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      ok: false,
      code: 'INVALID_KEY',
      error: 'No se pudo leer el contenido de la clave de licencia.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      ok: false,
      code: 'INVALID_KEY',
      error: 'Estructura de licencia inválida.',
    };
  }

  const candidate = parsed as Partial<LicensePayload>;
  if (
    candidate.v !== 1 ||
    (candidate.type !== 'TRIAL' && candidate.type !== 'FULL') ||
    typeof candidate.deviceId !== 'string' ||
    !candidate.deviceId.trim() ||
    typeof candidate.issuedAt !== 'string' ||
    !candidate.issuedAt.trim()
  ) {
    return {
      ok: false,
      code: 'INVALID_KEY',
      error: 'La licencia no contiene los campos obligatorios.',
    };
  }

  if (candidate.type === 'TRIAL') {
    if (typeof candidate.expiresAt !== 'string' || !isValidIsoCalendarDate(candidate.expiresAt)) {
      return {
        ok: false,
        code: 'INVALID_KEY',
        error: 'La licencia TRIAL no tiene una fecha de vencimiento válida (YYYY-MM-DD).',
      };
    }
  }

  const tokenDeviceId = normalizeDeviceId(candidate.deviceId);
  const currentDeviceId = normalizeDeviceId(expectedDeviceId);
  if (tokenDeviceId !== currentDeviceId) {
    return {
      ok: false,
      code: 'DEVICE_MISMATCH',
      error: `Esta clave pertenece a otro equipo (${tokenDeviceId}) y no coincide con este ID (${currentDeviceId}).`,
    };
  }

  return {
    ok: true,
    payload: {
      v: 1,
      deviceId: tokenDeviceId,
      type: candidate.type,
      issuedAt: candidate.issuedAt,
      expiresAt: candidate.expiresAt,
      clientName: typeof candidate.clientName === 'string' ? candidate.clientName.trim() : undefined,
    },
  };
}
