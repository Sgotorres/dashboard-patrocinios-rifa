import React, { useEffect, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { Sidebar, type ActiveTab } from './Sidebar';
import { Header } from './Header';
import { TrialBanner } from '../license/TrialBanner';
import { useModalStore } from '../../stores/useModalStore';
import {
  BACKUP_STATUS_EVENT,
  getBackupStatus,
  type BackupStatus,
} from '../../../core/utils/backupManager';

interface Props {
  activeTab?: ActiveTab;
  onSelectTab?: (tab: ActiveTab) => void;
  counts?: { all: number; paid: number; pending: number; unpaid: number };
  campaignName?: string;
  onOpenAddTicket?: () => void;
  onOpenBackup?: () => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<Props> = ({
  activeTab,
  onSelectTab,
  counts,
  campaignName,
  onOpenAddTicket,
  onOpenBackup,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [backupStatus, setBackupStatus] = useState<BackupStatus>(() => getBackupStatus());
  const openBackupModal = useModalStore((s) => s.openBackup);

  useEffect(() => {
    const syncStatus = () => {
      setBackupStatus(getBackupStatus());
    };
    window.addEventListener(BACKUP_STATUS_EVENT, syncStatus);
    const timer = window.setInterval(syncStatus, 60_000);
    return () => {
      window.removeEventListener(BACKUP_STATUS_EVENT, syncStatus);
      window.clearInterval(timer);
    };
  }, []);

  const handleOpenBackup = onOpenBackup ?? (() => openBackupModal(true));

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={onSelectTab}
        counts={counts}
        isOpenMobile={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          onOpenMobileSidebar={() => setMobileOpen(true)}
          onOpenAddTicket={onOpenAddTicket}
          onOpenBackup={onOpenBackup}
          campaignName={campaignName}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <TrialBanner />

          {backupStatus.isOverdue7Days && !bannerDismissed && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 shadow-xs">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  {backupStatus.daysSinceLastBackup !== null
                    ? `Han pasado ${backupStatus.daysSinceLastBackup} días desde tu último respaldo JSON.`
                    : 'Han pasado más de 7 días sin descargar un respaldo JSON de la campaña.'}{' '}
                  Descarga una copia preventiva para proteger tus datos locales.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenBackup}
                  className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer transition-colors"
                >
                  Abrir respaldo
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  className="p-1 rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 cursor-pointer"
                  aria-label="Ocultar aviso por ahora"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
};
