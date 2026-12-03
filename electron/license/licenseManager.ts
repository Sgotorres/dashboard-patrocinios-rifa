import fs from 'node:fs';
import path from 'node:path';
import { checkAndUpdateTrialClock } from './clockGuard';
import { sanitizeTokenInput, verifyLicenseToken } from './crypto';
import type { ActivateLicenseResult, LicensePayload, LicenseState } from './types';

const LICENSE_FILE = 'license.dat';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface LicenseManagerOptions {
  userDataDir: string;
  publicKeyPem: string;
  deviceId: string;
  now?: () => number;
}

function getEndOfLocalDayMs(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

export class LicenseManager {
  private readonly userDataDir: string;
  private readonly publicKeyPem: string;
  private readonly deviceId: string;
  private readonly now: () => number;
  private readonly licenseFilePath: string;

  constructor(options: LicenseManagerOptions) {
    this.userDataDir = options.userDataDir;
    this.publicKeyPem = options.publicKeyPem;
    this.deviceId = options.deviceId;
    this.now = options.now ?? (() => Date.now());
    this.licenseFilePath = path.join(this.userDataDir, LICENSE_FILE);
  }

  private buildBaseState(overrides: Partial<LicenseState>): LicenseState {
    return {
      isElectron: true,
      isLicensed: false,
      status: 'UNLICENSED',
      deviceId: this.deviceId,
      licenseType: null,
      clientName: null,
      issuedAt: null,
      expiresAt: null,
      daysRemaining: null,
      clockTampered: false,
      message: '',
      ...overrides,
    };
  }

  private evaluatePayload(payload: LicensePayload, checkClock: boolean): LicenseState {
    if (payload.type === 'FULL') {
      return this.buildBaseState({
        isLicensed: true,
        status: 'VALID_FULL',
        licenseType: 'FULL',
        clientName: payload.clientName ?? null,
        issuedAt: payload.issuedAt,
        expiresAt: null,
        daysRemaining: null,
        clockTampered: false,
        message: 'Licencia FULL permanente activa.',
      });
    }

    const nowMs = this.now();
    if (checkClock) {
      const clock = checkAndUpdateTrialClock(this.userDataDir, this.deviceId, nowMs);
      if (!clock.ok) {
        return this.buildBaseState({
          isLicensed: false,
          status: 'CLOCK_TAMPERED',
          licenseType: 'TRIAL',
          clientName: payload.clientName ?? null,
          issuedAt: payload.issuedAt,
          expiresAt: payload.expiresAt ?? null,
          daysRemaining: 0,
          clockTampered: true,
          message:
            'Se detectó un retroceso o alteración en la fecha del equipo. Restaura la fecha correcta del sistema o ingresa una clave FULL.',
        });
      }
    }

    const expiresAt = payload.expiresAt!;
    const deadlineMs = getEndOfLocalDayMs(expiresAt);
    if (nowMs > deadlineMs) {
      return this.buildBaseState({
        isLicensed: false,
        status: 'EXPIRED',
        licenseType: 'TRIAL',
        clientName: payload.clientName ?? null,
        issuedAt: payload.issuedAt,
        expiresAt,
        daysRemaining: 0,
        clockTampered: false,
        message: `El período de prueba (TRIAL) venció el ${expiresAt}. Ingresa una clave FULL para continuar.`,
      });
    }

    const daysRemaining = Math.max(0, Math.ceil((deadlineMs - nowMs) / MS_PER_DAY));
    return this.buildBaseState({
      isLicensed: true,
      status: 'VALID_TRIAL',
      licenseType: 'TRIAL',
      clientName: payload.clientName ?? null,
      issuedAt: payload.issuedAt,
      expiresAt,
      daysRemaining,
      clockTampered: false,
      message: `Licencia de prueba activa hasta el ${expiresAt}.`,
    });
  }

  getStatus(): LicenseState {
    if (!fs.existsSync(this.licenseFilePath)) {
      return this.buildBaseState({
        status: 'UNLICENSED',
        message: 'Aplicación pendiente de activación. Envía tu ID de equipo para recibir tu clave.',
      });
    }

    let rawToken = '';
    try {
      rawToken = fs.readFileSync(this.licenseFilePath, 'utf8');
    } catch {
      return this.buildBaseState({
        status: 'INVALID_KEY',
        message: 'No se pudo leer el archivo local de licencia.',
      });
    }

    const verified = verifyLicenseToken(rawToken, this.deviceId, this.publicKeyPem);
    if (!verified.ok) {
      return this.buildBaseState({
        status: verified.code,
        message: verified.error,
      });
    }

    return this.evaluatePayload(verified.payload, true);
  }

  activate(rawToken: string): ActivateLicenseResult {
    const cleanToken = sanitizeTokenInput(rawToken);
    if (!cleanToken) {
      return {
        success: false,
        state: this.getStatus(),
        error: 'Pega una clave de activación antes de continuar.',
      };
    }

    const verified = verifyLicenseToken(cleanToken, this.deviceId, this.publicKeyPem);
    if (!verified.ok) {
      return {
        success: false,
        state: this.getStatus(),
        error: verified.error,
      };
    }

    const evaluated = this.evaluatePayload(verified.payload, true);
    if (!evaluated.isLicensed) {
      return {
        success: false,
        state: evaluated,
        error: evaluated.message,
      };
    }

    try {
      fs.mkdirSync(this.userDataDir, { recursive: true });
      fs.writeFileSync(this.licenseFilePath, cleanToken, 'utf8');
    } catch {
      return {
        success: false,
        state: this.getStatus(),
        error: 'No se pudo guardar la licencia en el disco del equipo.',
      };
    }

    return {
      success: true,
      state: evaluated,
    };
  }
}
