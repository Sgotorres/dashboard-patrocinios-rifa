import { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ThemeProvider } from './core/context/ThemeContext';
import { AppLayout } from './presentation/components/layout/AppLayout';
import { useTicketStats } from './presentation/hooks/useTicketStats';
import { useMerchantsStore } from './presentation/stores/useMerchantsStore';
import { useModalStore } from './presentation/stores/useModalStore';

// Vistas
import { DashboardOverviewPage } from './presentation/pages/DashboardOverviewPage';
import { RaffleBoardPage } from './presentation/pages/RaffleBoardPage';
import { AllMerchantsPage } from './presentation/pages/AllMerchantsPage';
import { DebtorsPage } from './presentation/pages/DebtorsPage';
import { AbonosPage } from './presentation/pages/AbonosPage';

// Modales globales
import { AddTicketModal } from './presentation/components/merchants/AddTicketModal';
import { MerchantDetailModal } from './presentation/components/merchants/MerchantDetailModal';
import { QuickAbonoModal } from './presentation/components/merchants/QuickAbonoModal';
import { MerchantFormModal } from './presentation/components/merchants/MerchantFormModal';
import { CampaignConfigModal } from './presentation/components/dashboard/CampaignConfigModal';
import { BackupModal } from './presentation/components/common/BackupModal';
import { QuickSearchModal } from './presentation/components/common/QuickSearchModal';
import { ErrorBoundary } from './presentation/components/common/ErrorBoundary';
import { LicenseGateModal } from './presentation/components/license/LicenseGateModal';
import { LicenseUpgradeModal } from './presentation/components/license/LicenseUpgradeModal';
import { useLicenseStore } from './presentation/stores/useLicenseStore';

function DashboardApp() {
  const {
    stats,
    updateCampaign,
    refresh: refreshStats,
  } = useTicketStats();

  const merchants = useMerchantsStore((s) => s.merchants);
  const loadMerchants = useMerchantsStore((s) => s.loadMerchants);
  const createMerchant = useMerchantsStore((s) => s.createMerchant);
  const updateMerchant = useMerchantsStore((s) => s.updateMerchant);
  const markAsPaid = useMerchantsStore((s) => s.markAsPaid);
  const addPayment = useMerchantsStore((s) => s.addPayment);
  const removePayment = useMerchantsStore((s) => s.removePayment);
  const addTickets = useMerchantsStore((s) => s.addTickets);
  const toggleMerchantChecklist = useMerchantsStore((s) => s.toggleMerchantChecklist);
  const deleteMerchant = useMerchantsStore((s) => s.deleteMerchant);

  // Modal store state
  const isAddTicketOpen = useModalStore((s) => s.isAddTicketOpen);
  const preselectedTicketNumber = useModalStore((s) => s.preselectedTicketNumber);
  const isConfigOpen = useModalStore((s) => s.isConfigOpen);
  const isBackupOpen = useModalStore((s) => s.isBackupOpen);
  const isSearchOpen = useModalStore((s) => s.isSearchOpen);
  const detailMerchant = useModalStore((s) => s.detailMerchant);
  const editMerchant = useModalStore((s) => s.editMerchant);
  const abonoMerchant = useModalStore((s) => s.abonoMerchant);

  const openAddTicket = useModalStore((s) => s.openAddTicket);
  const openConfig = useModalStore((s) => s.openConfig);
  const openBackup = useModalStore((s) => s.openBackup);
  const openSearch = useModalStore((s) => s.openSearch);
  const openDetail = useModalStore((s) => s.openDetail);
  const openEdit = useModalStore((s) => s.openEdit);
  const openAbono = useModalStore((s) => s.openAbono);

  // Carga inicial
  useEffect(() => {
    loadMerchants();
  }, [loadMerchants]);

  // Atajo global Ctrl+K / Cmd+K para abrir el buscador rápido
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openSearch]);

  const currentDetailMerchant = detailMerchant
    ? merchants.find((m) => m.id === detailMerchant.id) || detailMerchant
    : null;

  return (
    <AppLayout campaignName={stats?.campaignName}>
      <Routes>
        <Route path="/" element={<DashboardOverviewPage />} />
        <Route path="/tablero" element={<RaffleBoardPage />} />
        <Route path="/patrocinadores" element={<AllMerchantsPage />} />
        <Route path="/deudores" element={<DebtorsPage />} />
        <Route path="/debtors" element={<Navigate to="/deudores" replace />} />
        <Route path="/abonos" element={<AbonosPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Registrar Nuevo Patrocinio / Añadir Espacios */}
      <AddTicketModal
        isOpen={isAddTicketOpen}
        onClose={() => openAddTicket(false)}
        defaultTicketPrice={stats?.ticketPriceCOP || stats?.ticketPrice || 50000}
        campaignName={stats?.campaignName}
        existingMerchants={merchants}
        preselectedNumber={preselectedTicketNumber}
        onRegisterNewMerchant={async (dto) => {
          const res = await createMerchant(dto);
          await refreshStats();
          return res;
        }}
        onAddTicketsToExisting={async (id, count, newNumbers) => {
          const res = await addTickets(id, count, newNumbers);
          await refreshStats();
          return res;
        }}
        onAddPaymentToExisting={addPayment}
      />

      {/* Detalle de Patrocinador */}
      <MerchantDetailModal
        merchant={currentDetailMerchant}
        isOpen={Boolean(detailMerchant)}
        campaignName={stats?.campaignName}
        onClose={() => openDetail(null)}
        onOpenAbono={openAbono}
        onMarkAsPaid={markAsPaid}
        onRemovePayment={removePayment}
        onToggleChecklist={toggleMerchantChecklist}
        onEdit={openEdit}
        onDelete={async (id) => {
          await deleteMerchant(id);
          await refreshStats();
        }}
        onAddTicket={() => openAddTicket(true)}
      />

      {/* Modal Rápido de Abono con Comprobante WhatsApp */}
      <QuickAbonoModal
        merchant={abonoMerchant}
        isOpen={Boolean(abonoMerchant)}
        campaignName={stats?.campaignName}
        onClose={() => openAbono(null)}
        onSubmit={addPayment}
      />

      {/* Editar Patrocinador */}
      <MerchantFormModal
        isOpen={Boolean(editMerchant)}
        initialData={editMerchant}
        existingMerchants={merchants}
        onClose={() => openEdit(null)}
        onSubmit={async (id, data) => {
          await updateMerchant(id, data);
          await refreshStats();
        }}
        onAddPayment={addPayment}
      />

      {/* Configuración de Campaña */}
      <CampaignConfigModal
        isOpen={isConfigOpen}
        onClose={() => openConfig(false)}
        stats={stats}
        onSave={updateCampaign}
      />

      {/* Respaldo y Restauración */}
      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => openBackup(false)}
        onDataRestored={async () => {
          await loadMerchants();
          await refreshStats();
        }}
      />

      {/* Buscador Rápido (Ctrl+K) */}
      <QuickSearchModal
        isOpen={isSearchOpen}
        onClose={() => openSearch(false)}
        merchants={merchants}
        campaignName={stats?.campaignName}
        onSelectMerchant={openDetail}
        onOpenAbono={openAbono}
      />
    </AppLayout>
  );
}

export function App() {
  const isElectron = useLicenseStore((s) => s.isElectron);
  const licenseLoading = useLicenseStore((s) => s.loading);
  const licenseState = useLicenseStore((s) => s.licenseState);
  const refreshLicense = useLicenseStore((s) => s.refreshLicense);

  useEffect(() => {
    if (isElectron) {
      void refreshLicense();
    }
  }, [isElectron, refreshLicense]);

  const isLockedInElectron =
    isElectron && !licenseLoading && licenseState !== null && !licenseState.isLicensed;

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <HashRouter>
          {isElectron && licenseLoading ? (
            <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex items-center justify-center p-6 text-xs text-slate-500 dark:text-slate-400 font-semibold">
              Verificando licencia local...
            </div>
          ) : isLockedInElectron && licenseState ? (
            <LicenseGateModal licenseState={licenseState} />
          ) : (
            <>
              <DashboardApp />
              <LicenseUpgradeModal />
            </>
          )}
          <Toaster richColors position="top-right" closeButton />
        </HashRouter>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
