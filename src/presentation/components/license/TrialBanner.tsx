import React from 'react';
import { Clock, KeyRound } from 'lucide-react';
import { useLicenseStore } from '../../stores/useLicenseStore';

export const TrialBanner: React.FC = () => {
  const licenseState = useLicenseStore((s) => s.licenseState);
  const openUpgradeModal = useLicenseStore((s) => s.openUpgradeModal);

  if (
    !licenseState ||
    !licenseState.isElectron ||
    !licenseState.isLicensed ||
    licenseState.licenseType !== 'TRIAL'
  ) {
    return null;
  }

  const daysText =
    licenseState.daysRemaining === 1
      ? '1 día restante'
      : `${licenseState.daysRemaining ?? 0} días restantes`;

  return (
    <div className="bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/80 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-sky-950 dark:text-sky-100 shadow-xs">
      <div className="flex items-center gap-2 min-w-0">
        <Clock className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />
        <span className="tabular-nums">
          <strong>Modo Prueba (TRIAL)</strong> — Vence el{' '}
          <strong>{licenseState.expiresAt}</strong> ({daysText}).
        </span>
      </div>
      <button
        type="button"
        onClick={() => openUpgradeModal(true)}
        className="px-3 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-bold cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
      >
        <KeyRound className="w-3.5 h-3.5" />
        <span>Ingresar clave FULL</span>
      </button>
    </div>
  );
};
