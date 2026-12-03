import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '../common/Modal';
import { useLicenseStore } from '../../stores/useLicenseStore';

export const LicenseUpgradeModal: React.FC = () => {
  const isOpen = useLicenseStore((s) => s.isUpgradeModalOpen);
  const licenseState = useLicenseStore((s) => s.licenseState);
  const activating = useLicenseStore((s) => s.activating);
  const lastError = useLicenseStore((s) => s.lastError);
  const activateLicense = useLicenseStore((s) => s.activateLicense);
  const openUpgradeModal = useLicenseStore((s) => s.openUpgradeModal);
  const clearError = useLicenseStore((s) => s.clearError);

  const [tokenInput, setTokenInput] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  if (!licenseState || !licenseState.isElectron) return null;

  const handleClose = () => {
    setTokenInput('');
    openUpgradeModal(false);
  };

  const handleCopyDeviceId = async () => {
    try {
      await navigator.clipboard.writeText(licenseState.deviceId);
      setCopiedId(true);
      toast.success('ID de equipo copiado');
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error('No se pudo copiar automáticamente.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await activateLicense(tokenInput);
    if (res.success) {
      setTokenInput('');
      toast.success('Licencia FULL activada sin pérdida de datos.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Actualizar a Licencia FULL"
      subtitle="Desbloqueo permanente sin reinstalar ni perder tu información local"
      maxWidth="sm"
    >
      <div className="space-y-4 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            ID de este equipo
          </span>
          <div className="flex items-center gap-2">
            <code className="flex-1 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-emerald-700 dark:text-emerald-400 text-center select-all">
              {licenseState.deviceId}
            </code>
            <button
              type="button"
              onClick={handleCopyDeviceId}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1 cursor-pointer"
            >
              {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="upgrade-license-key"
              className="font-bold text-slate-700 dark:text-slate-200 mb-1 flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Clave de Activación FULL</span>
            </label>
            <textarea
              id="upgrade-license-key"
              rows={3}
              value={tokenInput}
              onChange={(e) => {
                setTokenInput(e.target.value);
                if (lastError) clearError();
              }}
              placeholder="Pega aquí tu clave PATLIC-..."
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 font-mono text-[11px] focus:outline-none focus:border-emerald-700 resize-none"
              required
            />
          </div>

          {lastError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{lastError}</span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={activating || !tokenInput.trim()}
              className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{activating ? 'Activando...' : 'Activar FULL'}</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
