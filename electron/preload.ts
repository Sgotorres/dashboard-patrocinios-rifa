import { contextBridge, ipcRenderer } from 'electron';
import type { ActivateLicenseResult, LicenseState } from './license/types';

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  license: {
    getStatus: (): Promise<LicenseState> => ipcRenderer.invoke('license:get-status'),
    activate: (token: string): Promise<ActivateLicenseResult> =>
      ipcRenderer.invoke('license:activate', token),
  },
  openExternal: (url: string): Promise<boolean> => ipcRenderer.invoke('app:open-external', url),
});
