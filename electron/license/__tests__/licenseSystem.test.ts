// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { signLicenseToken, verifyLicenseToken } from '../crypto';
import { LicenseManager } from '../licenseManager';
import { CLOCK_TOLERANCE_MS } from '../clockGuard';
import { getOrCreateDeviceId } from '../deviceId';

function makeKeyPair() {
  return crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

describe('Sistema de Licencias Offline Ed25519', () => {
  let tempDir: string;
  let publicKey: string;
  let privateKey: string;
  const deviceId = 'PAT-A1B2-C3D4-E5F6';

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pat-license-test-'));
    const pair = makeKeyPair();
    publicKey = pair.publicKey;
    privateKey = pair.privateKey;
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('genera un deviceId estable con formato PAT-XXXX-XXXX-XXXX', () => {
    const id1 = getOrCreateDeviceId(tempDir);
    const id2 = getOrCreateDeviceId(tempDir);
    expect(id1).toMatch(/^PAT-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(id1).toBe(id2);
  });

  it('genera y verifica correctamente una licencia TRIAL válida y una licencia FULL', () => {
    let nowMs = new Date(2026, 11, 3, 10, 0, 0).getTime();
    const manager = new LicenseManager({
      userDataDir: tempDir,
      publicKeyPem: publicKey,
      deviceId,
      now: () => nowMs,
    });

    expect(manager.getStatus().isLicensed).toBe(false);
    expect(manager.getStatus().status).toBe('UNLICENSED');

    const trialToken = signLicenseToken(
      {
        v: 1,
        deviceId,
        type: 'TRIAL',
        issuedAt: '2026-12-03',
        expiresAt: '2026-12-10',
        clientName: 'Comercial Demo',
      },
      privateKey
    );

    const trialActivation = manager.activate(trialToken);
    expect(trialActivation.success).toBe(true);
    expect(trialActivation.state.isLicensed).toBe(true);
    expect(trialActivation.state.status).toBe('VALID_TRIAL');
    expect(trialActivation.state.licenseType).toBe('TRIAL');
    expect(trialActivation.state.expiresAt).toBe('2026-12-10');
    expect(trialActivation.state.daysRemaining).toBeGreaterThanOrEqual(7);

    // Transición de TRIAL a FULL conserva estado activado permanentemente
    const fullToken = signLicenseToken(
      {
        v: 1,
        deviceId,
        type: 'FULL',
        issuedAt: '2026-12-05',
        clientName: 'Comercial Demo',
      },
      privateKey
    );

    const fullActivation = manager.activate(fullToken);
    expect(fullActivation.success).toBe(true);
    expect(fullActivation.state.isLicensed).toBe(true);
    expect(fullActivation.state.status).toBe('VALID_FULL');
    expect(fullActivation.state.licenseType).toBe('FULL');
    expect(fullActivation.state.expiresAt).toBeNull();
  });

  it('rechaza claves manipuladas o emitidas para otro deviceId', () => {
    const validToken = signLicenseToken(
      {
        v: 1,
        deviceId,
        type: 'FULL',
        issuedAt: '2026-12-03',
      },
      privateKey
    );

    // Manipular payload manteniendo la firma original
    const [prefixAndPayload, sig] = validToken.split('.');
    const payloadB64 = prefixAndPayload.replace('PATLIC-', '');
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    decoded.clientName = 'Atacante';
    const tamperedPayloadB64 = Buffer.from(JSON.stringify(decoded), 'utf8').toString('base64url');
    const tamperedToken = `PATLIC-${tamperedPayloadB64}.${sig}`;

    const tamperedResult = verifyLicenseToken(tamperedToken, deviceId, publicKey);
    expect(tamperedResult.ok).toBe(false);
    if (!tamperedResult.ok) {
      expect(tamperedResult.code).toBe('INVALID_KEY');
    }

    // Manipular firma
    const badSigToken = `${prefixAndPayload}.${sig.slice(0, -2)}AA`;
    const badSigResult = verifyLicenseToken(badSigToken, deviceId, publicKey);
    expect(badSigResult.ok).toBe(false);

    // Otro deviceId
    const mismatchResult = verifyLicenseToken(validToken, 'PAT-9999-8888-7777', publicKey);
    expect(mismatchResult.ok).toBe(false);
    if (!mismatchResult.ok) {
      expect(mismatchResult.code).toBe('DEVICE_MISMATCH');
    }
  });

  it('expira el TRIAL al pasar la fecha límite y permite desbloquear con FULL', () => {
    let nowMs = new Date(2026, 11, 10, 23, 50, 0).getTime();
    const manager = new LicenseManager({
      userDataDir: tempDir,
      publicKeyPem: publicKey,
      deviceId,
      now: () => nowMs,
    });

    const trialToken = signLicenseToken(
      {
        v: 1,
        deviceId,
        type: 'TRIAL',
        issuedAt: '2026-12-03',
        expiresAt: '2026-12-10',
      },
      privateKey
    );

    expect(manager.activate(trialToken).success).toBe(true);
    expect(manager.getStatus().status).toBe('VALID_TRIAL');

    // Al día siguiente (2026-12-11 00:01) debe estar expirado
    nowMs = new Date(2026, 11, 11, 0, 1, 0).getTime();
    const expiredState = manager.getStatus();
    expect(expiredState.isLicensed).toBe(false);
    expect(expiredState.status).toBe('EXPIRED');

    // Activar FULL tras expiración funciona correctamente
    const fullToken = signLicenseToken(
      {
        v: 1,
        deviceId,
        type: 'FULL',
        issuedAt: '2026-12-11',
      },
      privateKey
    );
    const upgraded = manager.activate(fullToken);
    expect(upgraded.success).toBe(true);
    expect(upgraded.state.isLicensed).toBe(true);
    expect(upgraded.state.status).toBe('VALID_FULL');
  });

  it('detecta retroceso de reloj mayor a 5 minutos en TRIAL y desbloquea al restaurar fecha o usar FULL', () => {
    let nowMs = new Date(2026, 11, 5, 12, 0, 0).getTime();
    const manager = new LicenseManager({
      userDataDir: tempDir,
      publicKeyPem: publicKey,
      deviceId,
      now: () => nowMs,
    });

    const trialToken = signLicenseToken(
      {
        v: 1,
        deviceId,
        type: 'TRIAL',
        issuedAt: '2026-12-03',
        expiresAt: '2026-12-15',
      },
      privateKey
    );

    expect(manager.activate(trialToken).success).toBe(true);

    // Pequeño ajuste dentro de tolerancia (3 min) sigue válido
    nowMs -= 3 * 60 * 1000;
    expect(manager.getStatus().isLicensed).toBe(true);

    // Retroceso fuerte (1 día atrás, mayor a CLOCK_TOLERANCE_MS) bloquea
    nowMs -= CLOCK_TOLERANCE_MS + 60 * 60 * 1000;
    const tampered = manager.getStatus();
    expect(tampered.isLicensed).toBe(false);
    expect(tampered.status).toBe('CLOCK_TAMPERED');
    expect(tampered.clockTampered).toBe(true);

    // Si alguien edita el archivo de reloj manualmente también se detecta
    const clockFilePath = path.join(tempDir, 'license-clock.json');
    fs.writeFileSync(clockFilePath, JSON.stringify({ lastSeenAt: 1000, hmac: '00'.repeat(32) }));
    expect(manager.getStatus().status).toBe('CLOCK_TAMPERED');

    // Al ingresar clave FULL se desbloquea de inmediato
    const fullToken = signLicenseToken(
      {
        v: 1,
        deviceId,
        type: 'FULL',
        issuedAt: '2026-12-05',
      },
      privateKey
    );
    const fullRes = manager.activate(fullToken);
    expect(fullRes.success).toBe(true);
    expect(fullRes.state.isLicensed).toBe(true);
    expect(fullRes.state.status).toBe('VALID_FULL');
  });
});
