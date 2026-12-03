import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, Menu, Plus, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from '../common/ThemeToggle';
import type { ActiveTab } from './Sidebar';
import { useModalStore } from '../../stores/useModalStore';
import {
  BACKUP_STATUS_EVENT,
  getBackupStatus,
  type BackupStatus,
} from '../../../core/utils/backupManager';

interface Props {
  activeTab?: ActiveTab;
  onOpenMobileSidebar: () => void;
  onOpenAddTicket?: () => void;
  onOpenBackup?: () => void;
  campaignName?: string;
}

export const Header: React.FC<Props> = ({
  activeTab: propActiveTab,
  onOpenMobileSidebar,
  onOpenAddTicket,
  onOpenBackup,
}) => {
  const location = useLocation();
  const openAddTicket = useModalStore((s) => s.openAddTicket);
  const openBackup = useModalStore((s) => s.openBackup);
  const [backupStatus, setBackupStatus] = useState<BackupStatus>(() => getBackupStatus());

  useEffect(() => {
    const syncStatus = () => setBackupStatus(getBackupStatus());
    window.addEventListener(BACKUP_STATUS_EVENT, syncStatus);
    const timer = window.setInterval(syncStatus, 60_000);
    return () => {
      window.removeEventListener(BACKUP_STATUS_EVENT, syncStatus);
      window.clearInterval(timer);
    };
  }, []);

  const resolvedAddTicket = onOpenAddTicket ?? (() => openAddTicket(true));
  const resolvedBackup = onOpenBackup ?? (() => openBackup(true));

  const getTabFromPath = (pathname: string): ActiveTab => {
    if (pathname === '/tablero') return 'board';
    if (pathname === '/patrocinadores') return 'all-merchants';
    if (pathname === '/deudores') return 'debtors';
    if (pathname === '/abonos') return 'abonos';
    return 'dashboard';
  };

  const activeTab = propActiveTab ?? getTabFromPath(location.pathname);

  const titles: Record<ActiveTab, { title: string; subtitle?: string }> = {
    dashboard: {
      title: 'Control de Patrocinios & Rifa',
      subtitle: 'Seguimiento comercial, cobranza y espacios 00–99',
    },
    board: {
      title: 'Tablero de Números',
      subtitle: 'Disponibilidad y estado en tiempo real (00–99)',
    },
    'all-merchants': {
      title: 'Patrocinadores',
      subtitle: 'Directorio completo de comercios y espacios asignados',
    },
    debtors: {
      title: 'Patrocinadores Pendientes',
      subtitle: 'Comercios sin abonos registrados a la fecha',
    },
    abonos: {
      title: 'Patrocinadores con Abono',
      subtitle: 'Comercios con pagos parciales y saldo por liquidar',
    },
  };

  const { title, subtitle } = titles[activeTab] || titles.dashboard;

  const backupTooltip = backupStatus.needsBackup
    ? `Respaldo recomendado (${
        backupStatus.reason === 'changes'
          ? `${backupStatus.changesSinceBackup} cambios sin respaldar`
          : 'más de 7 días desde el último respaldo'
      })`
    : 'Copia de seguridad y restauración de datos';

  return (
    <header className="sticky top-0 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileSidebar}
          className="p-2 -ml-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl md:hidden cursor-pointer"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-white tracking-tight leading-snug truncate">
            {title}
          </h1>
          {subtitle ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{subtitle}</p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={resolvedBackup}
          className={`px-2.5 py-2 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-semibold border ${
            backupStatus.needsBackup
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-950'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title={backupTooltip}
        >
          {backupStatus.needsBackup ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          )}
          <span className="hidden md:inline">Respaldo</span>
          {backupStatus.needsBackup && (
            <span className="hidden lg:inline px-1.5 py-0.5 rounded-md bg-amber-200/80 dark:bg-amber-900 text-amber-950 dark:text-amber-100 text-[10px] font-bold">
              Respaldo recomendado
            </span>
          )}
        </button>

        <ThemeToggle className="hidden sm:flex" />

        <button
          type="button"
          onClick={resolvedAddTicket}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs cursor-pointer transition-colors active:scale-95 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Nuevo Patrocinio</span>
          <span className="sm:hidden">Nuevo</span>
        </button>
      </div>
    </header>
  );
};
