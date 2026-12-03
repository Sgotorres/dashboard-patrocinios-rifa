export type LicenseType = 'TRIAL' | 'FULL';

export interface LicensePayload {
  v: 1;
  deviceId: string;
  type: LicenseType;
  issuedAt: string;
  expiresAt?: string;
  clientName?: string;
}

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
