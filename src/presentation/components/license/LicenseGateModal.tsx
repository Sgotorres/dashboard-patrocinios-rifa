import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Download,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import type { LicenseState } from '../../../core/services/licenseService';
import { exportDatabaseToJSON } from '../../../core/utils/backupManager';
import { useLicenseStore } from '../../stores/useLicenseStore';

interface Props {
  licenseState: LicenseState;
}

export const LicenseGateModal: React.FC<Props> = ({ licenseState }) => {
  const [tokenInput, setTokenInput] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [exporting, setExporting] = useState(false);

  const activating = useLicenseStore((s) => s.activating);
  const lastError = useLicenseStore((s) => s.lastError);
  const activateLicense = useLicenseStore((s) => s.activateLicense);
  const clearError = useLicenseStore((s) => s.clearError);

  const handleCopyDeviceId = async () => {
    try {
      await navigator.clipboard.writeText(licenseState.deviceId);
      setCopiedId(true);
      toast.success('ID de equipo copiado al portapapeles');
      setTimeout(() => setCopiedId(false), 2500);
    } catch {
      toast.error('No se pudo copiar automáticamente; selecciona el código manualmente.');
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await activateLicense(tokenInput);
    if (result.success) {
      setTokenInput('');
      toast.success(
        result.state.licenseType === 'FULL'
          ? 'Licencia FULL activada permanentemente'
          : `Licencia TRIAL activada hasta ${result.state.expiresAt}`
      );
    }
  };

  const handleExportBackup = async () => {
    try {
      setExporting(true);
      await exportDatabaseToJSON();
      toast.success('Respaldo JSON descargado. Tus datos locales están a salvo.');
    } catch {
      toast.error('No se pudo generar el respaldo JSON.');
    } finally {
      setExporting(false);
    }
  };

  const isClockTampered = licenseState.status === 'CLOCK_TAMPERED' || licenseState.clockTampered;
  const isExpired = licenseState.status === 'EXPIRED';

  const headerTitle = isClockTampered
    ? 'Reloj del Sistema Alterado'
    : isExpired
    ? 'Período de Prueba Finalizado'
    : 'Activación Requerida';

  const headerSubtitle = isClockTampered
    ? 'El modo de prueba detectó un retroceso en la fecha del equipo.'
    : isExpired
    ? `Tu licencia TRIAL venció el ${licenseState.expiresAt || ''}. Tus datos siguen intactos.`
    : 'Esta aplicación funciona 100% offline y está vinculada a este equipo Windows.';

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Encabezado */}
        <div className="px-6 py-5 bg-slate-900 dark:bg-slate-950 text-white border-b border-slate-800 flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isClockTampered || isExpired ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
            }`}
          >
            {isClockTampered || isExpired ? (
              <Clock className="w-5 h-5" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight">{headerTitle}</h2>
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{headerSubtitle}</p>
          </div>
        </div>

        <div className="p-6 space-y-5 text-xs">
          {/* Mensaje de estado */}
          {(isClockTampered || isExpired) && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="space-y-1 leading-relaxed">
                <p className="font-bold">{licenseState.message}</p>
                <p className="text-[11px] opacity-90">
                  Tu información comercial y números 00–99 no han sido borrados. Activa una clave FULL o descarga un respaldo JSON.
                </p>
              </div>
            </div>
          )}

          {/* Device ID */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider text-[10px]">
                ID Único de este Equipo (Envíalo por WhatsApp)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-sm font-extrabold tracking-wider text-emerald-700 dark:text-emerald-400 select-all text-center">
                {licenseState.deviceId}
              </code>
              <button
                type="button"
                onClick={handleCopyDeviceId}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                {copiedId ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId ? 'Copiado' : 'Copiar ID'}</span>
              </button>
            </div>
          </div>

          {/* Formulario de activación */}
          <form onSubmit={handleActivate} className="space-y-3">
            <div>
              <label
                htmlFor="license-key-input"
                className="font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5"
              >
                <KeyRound className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>Clave de Activación (TRIAL o FULL)</span>
              </label>
              <textarea
                id="license-key-input"
                rows={3}
                value={tokenInput}
                onChange={(e) => {
                  setTokenInput(e.target.value);
                  if (lastError) clearError();
                }}
                placeholder="Pega aquí tu clave PATLIC-..."
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2.5 font-mono text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-700 resize-none"
                required
              />
            </div>

            {lastError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{lastError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={activating || !tokenInput.trim()}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 shadow-xs"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{activating ? 'Verificando firma...' : 'Activar Licencia'}</span>
            </button>
          </form>

          {/* Respaldo siempre accesible */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              ¿Necesitas respaldar tu base de datos antes de activar?
            </p>
            <button
              type="button"
              onClick={handleExportBackup}
              disabled={exporting}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exporting ? 'Exportando...' : 'Exportar Respaldo JSON'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
