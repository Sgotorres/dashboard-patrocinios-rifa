import React from 'react';
import type { PaymentStatus } from '../../../domain/models/Merchant';
import { Eye } from 'lucide-react';
import { formatMoney } from '../../../core/utils/currencyFormatter';

interface Props {
  status: PaymentStatus;
  amountPaid: number;
  totalFee: number;
  onClick?: () => void;
  interactive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const StatusCell: React.FC<Props> = ({
  status,
  amountPaid,
  totalFee,
  onClick,
  interactive = true,
  size = 'md',
  className = '',
}) => {
  const remaining = Math.max(0, totalFee - amountPaid);

  const configs = {
    paid: {
      label: 'Pagado',
      subtitle: `${formatMoney(amountPaid)} / ${formatMoney(totalFee)}`,
      dotClass: 'bg-emerald-600',
      containerClass:
        'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-950/50 dark:hover:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
      badgeClass:
        'bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200',
    },
    pending: {
      label: 'Con abono',
      subtitle: `Resta ${formatMoney(remaining)}`,
      dotClass: 'bg-amber-500',
      containerClass:
        'bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 text-amber-950 dark:text-amber-200 border-amber-200 dark:border-amber-800',
      badgeClass: 'bg-amber-100 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200',
    },
    unpaid: {
      label: 'Pendiente',
      subtitle: `Saldo ${formatMoney(totalFee)}`,
      dotClass: 'bg-rose-600',
      containerClass:
        'bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-rose-900 dark:text-rose-200 border-rose-200 dark:border-rose-800',
      badgeClass: 'bg-rose-100 dark:bg-rose-900/70 text-rose-800 dark:text-rose-200',
    },
  }[status];

  const sizeClasses = {
    sm: 'py-1.5 px-2.5 text-xs',
    md: 'py-2 px-3 text-xs',
    lg: 'py-3 px-4 text-sm',
  }[size];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive || !onClick}
      aria-label={`Estado: ${configs.label}. Presiona para ver detalle`}
      className={`w-full text-left rounded-xl font-semibold border transition-all duration-150 select-none flex items-center justify-between gap-2 ${
        configs.containerClass
      } ${sizeClasses} ${
        interactive ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'
      } ${className}`}
      title="Abrir detalle del patrocinador"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className={`w-2 h-2 rounded-full shrink-0 ${configs.dotClass}`} />
        <div className="leading-tight truncate">
          <div className="text-xs font-bold">{configs.label}</div>
          <div className="text-[10px] opacity-85 font-medium truncate tabular-nums">
            {configs.subtitle}
          </div>
        </div>
      </div>

      {interactive && (
        <span
          className={`shrink-0 flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-semibold ${configs.badgeClass}`}
        >
          <Eye className="w-3 h-3" />
          <span className="hidden sm:inline">Detalle</span>
        </span>
      )}
    </button>
  );
};
