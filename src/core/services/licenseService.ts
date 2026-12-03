export type LicenseType = 'TRIAL' | 'FULL';

export type LicenseStatusCode =
  | 'UNLICENSED'
  | 'VALID_TRIAL'
  | 'VALID_FULL'
  | 'EXPIRED'
  | 'CLOCK_TAMPERED'
  | 'INVALID_KEY'
  | 'DEVICE_MISMATCH';

export interface LicenseState {
  isElectron: boolean;
  isLicensed: boolean;
  status: LicenseStatusCode;
  deviceId: string;
  licenseType: LicenseType | null;
  clientName: string | null;
  issuedAt: string | null;
  expiresAt: string | null;
  daysRemaining: number | null;
  clockTampered: boolean;
  message: string;
}

export interface ActivateLicenseResult {
  success: boolean;
  state: LicenseState;
  error?: string;
}

export interface ElectronAPI {
  isElectron: boolean;
  license: {
    getStatus: () => Promise<LicenseState>;
    activate: (token: string) => Promise<ActivateLicenseResult>;
  };
  openExternal: (url: string) => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

const WEB_DEV_LICENSE_STATE: LicenseState = {
  isElectron: false,
  isLicensed: true,
  status: 'VALID_FULL',
  deviceId: 'WEB-DEV-MODE',
  licenseType: 'FULL',
  clientName: 'Entorno Web',
  issuedAt: null,
  expiresAt: null,
  daysRemaining: null,
  clockTampered: false,
  message: 'Ejecución en navegador web (sin restricción de licencia de escritorio).',
};

export function isElectronEnvironment(): boolean {
  return typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron);
}

export async function getLicenseStatus(): Promise<LicenseState> {
  if (typeof window === 'undefined' || !window.electronAPI?.license) {
    return WEB_DEV_LICENSE_STATE;
  }
  return window.electronAPI.license.getStatus();
}

export async function activateLicenseKey(token: string): Promise<ActivateLicenseResult> {
  if (typeof window === 'undefined' || !window.electronAPI?.license) {
    return {
      success: true,
      state: WEB_DEV_LICENSE_STATE,
    };
  }
  return window.electronAPI.license.activate(token);
}
