import { create } from 'zustand';
import {
  activateLicenseKey,
  getLicenseStatus,
  isElectronEnvironment,
  type ActivateLicenseResult,
  type LicenseState,
} from '../../core/services/licenseService';

interface LicenseStoreState {
  licenseState: LicenseState | null;
  isElectron: boolean;
  loading: boolean;
  activating: boolean;
  isUpgradeModalOpen: boolean;
  lastError: string | null;

  refreshLicense: () => Promise<LicenseState>;
  activateLicense: (token: string) => Promise<ActivateLicenseResult>;
  openUpgradeModal: (open?: boolean) => void;
  clearError: () => void;
}

export const useLicenseStore = create<LicenseStoreState>((set) => ({
  licenseState: null,
  isElectron: isElectronEnvironment(),
  loading: isElectronEnvironment(),
  activating: false,
  isUpgradeModalOpen: false,
  lastError: null,

  refreshLicense: async () => {
    const inElectron = isElectronEnvironment();
    if (inElectron) {
      set({ loading: true, isElectron: true });
    }
    try {
      const state = await getLicenseStatus();
      set({
        licenseState: state,
        isElectron: state.isElectron,
        loading: false,
        lastError: null,
      });
      return state;
    } catch {
      const fallback: LicenseState = {
        isElectron: inElectron,
        isLicensed: !inElectron,
        status: inElectron ? 'INVALID_KEY' : 'VALID_FULL',
        deviceId: inElectron ? 'ERROR-LECTURA' : 'WEB-DEV-MODE',
        licenseType: inElectron ? null : 'FULL',
        clientName: null,
        issuedAt: null,
        expiresAt: null,
        daysRemaining: null,
        clockTampered: false,
        message: inElectron
          ? 'No se pudo verificar la licencia local del equipo.'
          : 'Entorno web activo.',
      };
      set({ licenseState: fallback, isElectron: inElectron, loading: false });
      return fallback;
    }
  },

  activateLicense: async (token: string) => {
    set({ activating: true, lastError: null });
    try {
      const result = await activateLicenseKey(token);
      set({
        licenseState: result.state,
        isElectron: result.state.isElectron,
        activating: false,
        lastError: result.success ? null : result.error || 'No se pudo activar la licencia.',
        isUpgradeModalOpen: result.success ? false : undefined,
      });
      return result;
    } catch {
      const message = 'Error de comunicación con el módulo de licencias.';
      set({ activating: false, lastError: message });
      return {
        success: false,
        state: {
          isElectron: true,
          isLicensed: false,
          status: 'INVALID_KEY',
          deviceId: 'ERROR-LECTURA',
          licenseType: null,
          clientName: null,
          issuedAt: null,
          expiresAt: null,
          daysRemaining: null,
          clockTampered: false,
          message,
        },
        error: message,
      };
    }
  },

  openUpgradeModal: (open = true) => set({ isUpgradeModalOpen: open, lastError: null }),
  clearError: () => set({ lastError: null }),
}));
