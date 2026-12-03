import { app, BrowserWindow, ipcMain, session, shell } from 'electron';
import path from 'node:path';
import { getOrCreateDeviceId } from './license/deviceId';
import { LicenseManager } from './license/licenseManager';
import { LICENSE_PUBLIC_KEY_PEM } from './license/publicKey';

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['https:', 'http:', 'whatsapp:', 'mailto:', 'tel:']);
const ALLOWED_CLIPBOARD_PERMISSIONS = new Set(['clipboard-read', 'clipboard-sanitized-write']);

let mainWindow: BrowserWindow | null = null;
let licenseManager: LicenseManager | null = null;

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

function openExternalSafe(rawUrl: string): Promise<boolean> {
  if (!isSafeExternalUrl(rawUrl)) {
    return Promise.resolve(false);
  }
  return shell
    .openExternal(rawUrl)
    .then(() => true)
    .catch(() => false);
}

function getLicenseManager(): LicenseManager {
  if (!licenseManager) {
    const userDataDir = app.getPath('userData');
    const deviceId = getOrCreateDeviceId(userDataDir);
    licenseManager = new LicenseManager({
      userDataDir,
      publicKeyPem: LICENSE_PUBLIC_KEY_PEM,
      deviceId,
    });
  }
  return licenseManager;
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    title: 'Control de Patrocinios & Rifa',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  // Abrir enlaces externos (wa.me, whatsapp://, redes, etc.) en el navegador/app del sistema
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void openExternalSafe(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, targetUrl) => {
    const devServerUrl = process.env.VITE_DEV_SERVER_URL;
    const isInternalFile = targetUrl.startsWith('file://');
    const isInternalDev = Boolean(devServerUrl && targetUrl.startsWith(devServerUrl));
    if (!isInternalFile && !isInternalDev) {
      event.preventDefault();
      if (isSafeExternalUrl(targetUrl)) {
        void openExternalSafe(targetUrl);
      }
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    void win.loadURL(devServerUrl);
  } else {
    void win.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  return win;
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    // Permitir lectura/escritura de portapapeles para copia de comprobantes PNG (html-to-image)
    session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
      return ALLOWED_CLIPBOARD_PERMISSIONS.has(permission);
    });
    session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
      callback(ALLOWED_CLIPBOARD_PERMISSIONS.has(permission));
    });

    ipcMain.handle('license:get-status', () => {
      return getLicenseManager().getStatus();
    });

    ipcMain.handle('license:activate', (_event, token: unknown) => {
      const rawToken = typeof token === 'string' ? token : '';
      return getLicenseManager().activate(rawToken);
    });

    ipcMain.handle('app:open-external', (_event, url: unknown) => {
      return typeof url === 'string' ? openExternalSafe(url) : false;
    });

    mainWindow = createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
