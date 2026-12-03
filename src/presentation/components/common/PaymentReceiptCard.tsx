import React, { useRef, useState } from 'react';
import { toBlob, toPng } from 'html-to-image';
import { Download, MessageCircle, CheckCircle2, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import type { Merchant, PaymentMethod } from '../../../domain/models/Merchant';
import { formatMoney } from '../../../core/utils/currencyFormatter';
import { formatTicketNumber, normalizeTicketNumbers } from '../../../core/utils/ticketNumbers';
import {
  buildPaymentReceiptMessage,
  buildWhatsAppUrl,
} from '../../../core/utils/whatsappUtils';

interface Props {
  merchant: Merchant;
  campaignName?: string;
  paymentAmount?: number;
  paymentMethod?: PaymentMethod;
  paymentDate?: string;
}

/**
 * Comprobante digital en COP exportable como imagen PNG (descarga y copia al portapapeles)
 * y envío directo por WhatsApp.
 */
export const PaymentReceiptCard: React.FC<Props> = ({
  merchant,
  campaignName = 'Control de Patrocinios & Rifa',
  paymentAmount,
  paymentMethod,
  paymentDate,
}) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fallbackDate] = useState(() => new Date().toISOString());

  const supportsClipboardImage =
    typeof window !== 'undefined' &&
    typeof ClipboardItem !== 'undefined' &&
    Boolean(navigator.clipboard?.write);

  const remaining = Math.max(0, merchant.totalFee - merchant.amountPaid);
  const numbers = normalizeTicketNumbers(merchant.ticketNumbers || []);
  const dateObj = new Date(paymentDate || fallbackDate);
  const dateFormatted = dateObj.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const statusLabel =
    merchant.paymentStatus === 'paid'
      ? 'Pagado'
      : merchant.paymentStatus === 'pending'
      ? 'Con abono'
      : 'Pendiente';

  const statusDotClass =
    merchant.paymentStatus === 'paid'
      ? 'bg-emerald-600'
      : merchant.paymentStatus === 'pending'
      ? 'bg-amber-500'
      : 'bg-rose-600';

  const waUrl = buildWhatsAppUrl(
    merchant.phone,
    buildPaymentReceiptMessage({
      merchant,
      campaignName,
      paymentAmount,
      paymentMethod,
      paymentDate,
    })
  );

  const handleDownloadImage = async () => {
    if (!receiptRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(receiptRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const slug = merchant.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const link = document.createElement('a');
      link.download = `comprobante-${slug || 'patrocinio'}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Comprobante PNG descargado');
    } catch {
      toast.error('No se pudo generar el comprobante PNG');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyImage = async () => {
    if (!receiptRef.current || !supportsClipboardImage) return;
    setCopying(true);
    try {
      const blob = await toBlob(receiptRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      if (!blob) throw new Error('No se pudo generar la imagen');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      toast.success('Comprobante copiado al portapapeles');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('No se pudo copiar la imagen al portapapeles');
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Tarjeta limpia renderizada para captura PNG (sin imágenes externas) */}
      <div
        ref={receiptRef}
        className="bg-white text-slate-900 border border-slate-200 rounded-xl p-4 space-y-3 text-left shadow-xs"
      >
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              {campaignName}
            </p>
            <h4 className="text-sm font-extrabold text-slate-900 mt-0.5">
              Comprobante de Patrocinio
            </h4>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700">
            <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
            {statusLabel}
          </span>
        </div>

        <div className="space-y-1.5 text-[11px]">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Comercio:</span>
            <span className="font-bold text-slate-900 text-right">{merchant.name}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Fecha:</span>
            <span className="font-semibold text-slate-700 tabular-nums">{dateFormatted}</span>
          </div>
          {paymentMethod && (
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Método de pago:</span>
              <span className="font-semibold text-slate-800">{paymentMethod}</span>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Números Asignados (00–99)
          </div>
          {numbers.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {numbers.map((n) => (
                <span
                  key={n}
                  className="px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[11px] font-bold tabular-nums"
                >
                  {formatTicketNumber(n)}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[11px] font-semibold text-slate-700 tabular-nums">
              {merchant.ticketsCount} espacio(s)
            </span>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200 space-y-1 text-[11px]">
          <div className="flex justify-between">
            <span className="text-slate-500">Total pautado:</span>
            <span className="font-bold text-slate-900 tabular-nums">
              {formatMoney(merchant.totalFee, true)}
            </span>
          </div>
          {paymentAmount !== undefined && paymentAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-500">Abono registrado:</span>
              <span className="font-bold text-emerald-700 tabular-nums">
                +{formatMoney(paymentAmount, true)}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500">Total abonado:</span>
            <span className="font-bold text-emerald-700 tabular-nums">
              {formatMoney(merchant.amountPaid, true)}
            </span>
          </div>
          <div className="flex justify-between pt-1 border-t border-slate-100 text-xs">
            <span className="font-bold text-slate-700">Saldo pendiente:</span>
            <span
              className={`font-extrabold tabular-nums ${
                remaining > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {formatMoney(remaining, true)}
            </span>
          </div>
        </div>

        {remaining === 0 && (
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 pt-1">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Pauta liquidada al 100%. ¡Gracias por su patrocinio!</span>
          </div>
        )}
      </div>

      {/* Acciones del comprobante en 1 clic */}
      <div className="flex flex-wrap gap-2">
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Enviar por WhatsApp</span>
          </a>
        )}
        <button
          type="button"
          onClick={handleDownloadImage}
          disabled={downloading}
          className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'Generando...' : 'Descargar recibo PNG'}</span>
        </button>
        {supportsClipboardImage && (
          <button
            type="button"
            onClick={handleCopyImage}
            disabled={copying}
            className="py-2 px-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
            title="Copiar imagen PNG del comprobante al portapapeles"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copied ? '¡Copiado!' : copying ? 'Copiando...' : 'Copiar PNG'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
