import React, { useEffect, useMemo, useState } from 'react';
import type { Merchant } from '../../../domain/models/Merchant';
import { LogoAvatar } from './LogoAvatar';
import {
  Search,
  DollarSign,
  MessageCircle,
  X,
  Store,
  Phone,
  MapPin,
  ArrowRight,
} from 'lucide-react';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import { formatTicketNumber } from '../../../core/utils/ticketNumbers';
import { buildDebtReminderMessage, buildWhatsAppUrl } from '../../../core/utils/whatsappUtils';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  merchants: Merchant[];
  campaignName?: string;
  onSelectMerchant: (merchant: Merchant) => void;
  onOpenAbono: (merchant: Merchant) => void;
}

interface ContentProps {
  onClose: () => void;
  merchants: Merchant[];
  campaignName?: string;
  onSelectMerchant: (merchant: Merchant) => void;
  onOpenAbono: (merchant: Merchant) => void;
}

const QuickSearchContent: React.FC<ContentProps> = ({
  onClose,
  merchants,
  campaignName,
  onSelectMerchant,
  onOpenAbono,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const results = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return merchants.slice(0, 8);

    return merchants.filter((m) => {
      const matchesNumber =
        Array.isArray(m.ticketNumbers) &&
        m.ticketNumbers.some((n) => formatTicketNumber(n).includes(clean));
      return (
        m.name.toLowerCase().includes(clean) ||
        m.phone.toLowerCase().includes(clean) ||
        m.address.toLowerCase().includes(clean) ||
        (m.socialUrl && m.socialUrl.toLowerCase().includes(clean)) ||
        matchesNumber
      );
    });
  }, [merchants, query]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden z-10 flex flex-col max-h-[75vh]">
        <div className="flex items-center px-4 py-3.5 border-b border-[#E2E8F0] dark:border-slate-800 gap-3">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            autoFocus
            type="text"
            placeholder="Buscar patrocinador, teléfono o número (00–99)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
            ESC
          </span>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2">
          {results.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Store className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-xs font-semibold">
                No se encontraron patrocinadores con esa búsqueda
              </p>
            </div>
          ) : (
            results.map((m) => {
              const remaining = Math.max(0, m.totalFee - m.amountPaid);
              const waUrl =
                remaining > 0
                  ? buildWhatsAppUrl(m.phone, buildDebtReminderMessage(m, campaignName))
                  : '';

              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectMerchant(m);
                      onClose();
                    }}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <LogoAvatar
                      name={m.name}
                      logoUrl={m.logoUrl}
                      socialUrl={m.socialUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-xs text-[#0F172A] dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 truncate">
                          {m.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          <span>{m.phone}</span>
                        </span>
                        {m.address && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1 truncate max-w-[150px]">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{m.address}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <div className="text-right text-xs tabular-nums">
                      {remaining > 0 ? (
                        <span className="font-bold text-rose-600 dark:text-rose-400 block">
                          Saldo: {formatMoney(remaining)}
                        </span>
                      ) : (
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 block">
                          Pagado
                        </span>
                      )}
                    </div>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                        title="Recordar saldo por WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}

                    {m.paymentStatus !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenAbono(m);
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-900 dark:text-amber-300 font-bold text-[11px] border border-amber-300 dark:border-amber-500/40 cursor-pointer flex items-center gap-1"
                        title="Registrar Abono"
                      >
                        <DollarSign className="w-3 h-3" />
                        <span>Abonar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onSelectMerchant(m);
                        onClose();
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/40 border-t border-[#E2E8F0] dark:border-slate-800 text-[11px] text-slate-500 flex justify-between items-center tabular-nums">
          <span>{results.length} patrocinadores coincidentes</span>
          <span className="text-[10px] text-slate-400">Haz clic para abrir el detalle</span>
        </div>
      </div>
    </div>
  );
};

export const QuickSearchModal: React.FC<Props> = ({
  isOpen,
  onClose,
  merchants,
  campaignName,
  onSelectMerchant,
  onOpenAbono,
}) => {
  if (!isOpen) return null;

  return (
    <QuickSearchContent
      onClose={onClose}
      merchants={merchants}
      campaignName={campaignName}
      onSelectMerchant={onSelectMerchant}
      onOpenAbono={onOpenAbono}
    />
  );
};
