import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { formatCurrency, formatDateDDMMYYYY, getTodayLocal } from "@/lib/format";

export interface ReportRow {
  id: string;
  date: string | Date;
  kind: "expense" | "income";
  description: string;
  category: string;
  payment_method: string;
  amount: number;
  currency: string;
}

export interface ReportExportParams {
  periodLabel: string;
  currency: string;
  userEmail?: string;
  totalIncomes: number;
  totalExpenses: number;
  rows: ReportRow[];
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeCsv(val: unknown, isNumeric = false): string {
  let s = String(val ?? "");
  // Neutralize Excel/LibreOffice formula injection on non-numeric cells
  if (!isNumeric && /^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function buildReportHtml(params: ReportExportParams): string {
  const { periodLabel, currency, userEmail, totalIncomes, totalExpenses, rows } = params;
  const netBalance = totalIncomes - totalExpenses;
  const savingsRate =
    totalIncomes > 0 ? Math.round(((totalIncomes - totalExpenses) / totalIncomes) * 100) : 0;

  const tableRows = rows
    .map((r) => {
      const sign = r.kind === "expense" ? "-" : "+";
      const color = r.kind === "expense" ? "#BE123C" : "#0F766E";
      const typeLabel = r.kind === "expense" ? "Gasto" : "Ingreso";
      return `
        <tr>
          <td>${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
          <td>${escapeHtml(typeLabel)}</td>
          <td>${escapeHtml(r.description || r.category)}</td>
          <td>${escapeHtml(r.category)}</td>
          <td>${escapeHtml(r.payment_method)}</td>
          <td style="text-align:right;font-weight:700;color:${color}">
            ${sign}${escapeHtml(formatCurrency(Number(r.amount || 0), r.currency || currency))}
          </td>
        </tr>`;
    })
    .join("");

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <style>
        @page { margin: 20px; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0F172A; margin: 16px; }
        .header { border-bottom: 2px solid #0F172A; padding-bottom: 12px; margin-bottom: 18px; }
        .brand { font-size: 20px; font-weight: 800; color: #0F172A; }
        .sub { font-size: 11px; color: #475569; margin-top: 4px; }
        .kpis { width: 100%; border-collapse: separate; border-spacing: 8px 0; margin: 0 -8px 18px -8px; }
        .kpi { border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px 12px; background: #F8FAFC; vertical-align: top; }
        .kpi-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.7px; color: #475569; font-weight: 700; }
        .kpi-val { font-size: 15px; font-weight: 800; margin-top: 4px; }
        table.ledger { width: 100%; border-collapse: collapse; font-size: 11px; }
        table.ledger th { text-align: left; background: #0F172A; color: #FFFFFF; padding: 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
        table.ledger td { padding: 7px 8px; border-bottom: 1px solid #E2E8F0; }
        table.ledger tr:nth-child(even) td { background: #F8FAFC; }
        .footer { margin-top: 20px; font-size: 10px; color: #64748B; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand">FinTrack · Estado de Cuenta</div>
        <div class="sub">
          Período: ${escapeHtml(periodLabel)}${userEmail ? ` · ${escapeHtml(userEmail)}` : ""} · Emitido: ${escapeHtml(formatDateDDMMYYYY(getTodayLocal()))}
        </div>
      </div>

      <table class="kpis">
        <tr>
          <td class="kpi">
            <div class="kpi-label">Total Ingresos</div>
            <div class="kpi-val" style="color:#0F766E">+${escapeHtml(formatCurrency(totalIncomes, currency))}</div>
          </td>
          <td class="kpi">
            <div class="kpi-label">Total Gastos</div>
            <div class="kpi-val" style="color:#BE123C">-${escapeHtml(formatCurrency(totalExpenses, currency))}</div>
          </td>
          <td class="kpi">
            <div class="kpi-label">Balance Neto (${savingsRate}%)</div>
            <div class="kpi-val" style="color:${netBalance >= 0 ? "#0F172A" : "#BE123C"}">${escapeHtml(formatCurrency(netBalance, currency))}</div>
          </td>
        </tr>
      </table>

      <table class="ledger">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Tipo</th>
            <th>Descripción</th>
            <th>Categoría</th>
            <th>Método</th>
            <th style="text-align:right">Monto</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows || '<tr><td colspan="6" style="text-align:center;padding:18px;color:#64748B">Sin movimientos en este período.</td></tr>'}
        </tbody>
      </table>

      <div class="footer">FinTrack · ${rows.length} movimientos</div>
    </body>
    </html>
  `;
}

export async function exportReportPDF(params: ReportExportParams): Promise<void> {
  const html = buildReportHtml(params);

  try {
    const result = await Print.printToFileAsync({ html, base64: false });
    if (result?.uri) {
      let shareUri = result.uri;
      try {
        const namedFile = new File(Paths.cache, `FinTrack_Estado_Cuenta_${getTodayLocal()}.pdf`);
        const srcFile = new File(result.uri);
        if (namedFile.exists) {
          namedFile.delete();
        }
        srcFile.copy(namedFile);
        shareUri = namedFile.uri;
      } catch {
        // Keep original temp URI if copy fails
      }

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        try {
          await Sharing.shareAsync(shareUri, {
            mimeType: "application/pdf",
            dialogTitle: "Guardar o compartir estado de cuenta PDF",
            UTI: "com.adobe.pdf",
          });
        } finally {
          // Remove temporary financial statement from cache after sharing
          try {
            const tempFile = new File(shareUri);
            if (tempFile.exists) tempFile.delete();
          } catch {}
        }
        return;
      }
    }
  } catch {
    // Fallback to native Android Print / "Guardar como PDF" dialog
  }

  await Print.printAsync({ html });
}

export async function exportReportCSV(params: ReportExportParams): Promise<void> {
  const { currency, rows } = params;
  const header = ["Fecha", "Tipo", "Descripción", "Categoría", "Método de Pago", "Moneda", "Monto"];
  const lines = [
    header.map((h) => escapeCsv(h)).join(","),
    ...rows.map((r) => {
      const signedAmount =
        r.kind === "expense" ? -Math.abs(Number(r.amount || 0)) : Math.abs(Number(r.amount || 0));
      return [
        escapeCsv(formatDateDDMMYYYY(r.date)),
        escapeCsv(r.kind === "expense" ? "Gasto" : "Ingreso"),
        escapeCsv(r.description || r.category),
        escapeCsv(r.category),
        escapeCsv(r.payment_method),
        escapeCsv(r.currency || currency),
        escapeCsv(signedAmount.toFixed(2), true),
      ].join(",");
    }),
  ];

  // UTF-8 BOM so Excel preserves Spanish accents and currency symbols cleanly
  const csvContent = "\uFEFF" + lines.join("\r\n");
  const filename = `FinTrack_Reporte_${getTodayLocal()}.csv`;
  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.write(csvContent);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    if (file.exists) file.delete();
    throw new Error("Este dispositivo no permite compartir archivos.");
  }

  try {
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      dialogTitle: "Exportar reporte CSV (Excel)",
    });
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {}
  }
}
