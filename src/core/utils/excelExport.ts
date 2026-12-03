import type { Merchant } from '../../domain/models/Merchant';
import type { RaffleStats } from '../../domain/models/RaffleStats';
import { formatMoney } from './currencyFormatter';
import { formatTicketList } from './ticketNumbers';

export type ExportFormat = 'styled-xls' | 'clean-csv';

export function exportMerchantsToExcel(
  merchants: Merchant[],
  stats: RaffleStats | null,
  fileNamePrefix: string = 'reporte-patrocinios',
  format: ExportFormat = 'styled-xls'
): void {
  const timestamp = new Date().toISOString().slice(0, 10);
  const totalTickets = merchants.reduce((sum, m) => sum + m.ticketsCount, 0);

  const getStatusText = (status: string) => {
    if (status === 'paid') return 'PAGADO';
    if (status === 'pending') return 'CON ABONO';
    return 'PENDIENTE';
  };

  if (format === 'clean-csv') {
    const escapeCSV = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;

    const headers = [
      'Patrocinador',
      'Teléfono',
      'Espacios',
      'Números (00-99)',
      'Total a Pagar (COP)',
      'Abonado (COP)',
      'Saldo Pendiente (COP)',
      'Estado',
      'Logo Recibido',
      'Publicidad Activa',
    ];

    const dataRows = merchants.map((m) => {
      const remaining = Math.max(0, m.totalFee - m.amountPaid);
      const phoneCell = `="${m.phone.trim()}"`;
      const numbersStr = m.ticketNumbers?.length ? formatTicketList(m.ticketNumbers) : '-';
      return [
        escapeCSV(m.name),
        phoneCell,
        m.ticketsCount,
        escapeCSV(numbersStr),
        escapeCSV(formatMoney(m.totalFee)),
        escapeCSV(formatMoney(m.amountPaid)),
        escapeCSV(formatMoney(remaining)),
        escapeCSV(getStatusText(m.paymentStatus)),
        escapeCSV(m.logoReceived ? 'Sí' : 'No'),
        escapeCSV(m.adActive ? 'Sí' : 'No'),
      ].join(';');
    });

    const csvContent = '\uFEFFsep=;\n' + [headers.join(';'), ...dataRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileNamePrefix}_${timestamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  // Formato HTML Excel (.xls)
  const rowsHtml = merchants
    .map((m) => {
      const remaining = Math.max(0, m.totalFee - m.amountPaid);
      const numbersStr = m.ticketNumbers?.length ? formatTicketList(m.ticketNumbers) : '-';
      const statusBg =
        m.paymentStatus === 'paid'
          ? '#d1fae5; color: #065f46; font-weight: bold;'
          : m.paymentStatus === 'pending'
          ? '#fef3c7; color: #78350f; font-weight: bold;'
          : '#fee2e2; color: #991b1b; font-weight: bold;';

      return `
      <tr>
        <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">${m.name}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0;">${m.address}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; mso-number-format:'\\@';">${m.phone}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; font-weight: bold;">${m.ticketsCount}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; mso-number-format:'\\@';">${numbersStr}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right;">${formatMoney(m.totalFee)}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right; color: #047857; font-weight: bold;">${formatMoney(m.amountPaid)}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right; color: ${remaining > 0 ? '#be123c' : '#64748b'}; font-weight: bold;">${formatMoney(remaining)}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center; background-color: ${statusBg}">${getStatusText(m.paymentStatus)}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${m.logoReceived ? 'Sí' : 'No'}</td>
        <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${m.adActive ? 'Sí' : 'No'}</td>
      </tr>
    `;
    })
    .join('');

  const htmlContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>Control de Patrocinios</x:Name>
                <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
      </head>
      <body style="font-family: Arial, sans-serif; font-size: 11px;">
        <h2 style="color: #0f172a; margin-bottom: 4px;">${stats?.campaignName || 'Control de Patrocinios & Rifa 2026'}</h2>
        <p style="color: #64748b; margin-top: 0;">Reporte de cobranza en COP emitido el ${timestamp} | Espacios Colocados: ${totalTickets} / 100</p>
        <table style="border-collapse: collapse; width: 100%;">
          <thead>
            <tr style="background-color: #0f172a; color: #ffffff; text-align: left; font-size: 11px;">
              <th style="padding: 10px 8px; border: 1px solid #1e293b;">Patrocinador</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b;">Dirección</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b;">Teléfono</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b; text-align: center;">Espacios</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b;">Números (00-99)</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b; text-align: right;">Total Pactado (COP)</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b; text-align: right;">Abonado (COP)</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b; text-align: right;">Saldo Pendiente (COP)</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b; text-align: center;">Estado</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b; text-align: center;">Logo</th>
              <th style="padding: 10px 8px; border: 1px solid #1e293b; text-align: center;">Publicidad Activa</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileNamePrefix}_${timestamp}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
