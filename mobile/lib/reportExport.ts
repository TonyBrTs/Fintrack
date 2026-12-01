import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { formatCurrency, formatDateDDMMYYYY, getTodayLocal } from "@/lib/format";
import { FINTRACK_LOGO_DATA_URI } from "@/lib/reportLogoBase64";
import type { Goal } from "@/types";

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
  userName?: string;
  userEmail?: string;
  kindFilter?: "all" | "expense" | "income";
  totalIncomes: number;
  totalExpenses: number;
  rows: ReportRow[];
  goals?: Goal[];
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeCsv(value: unknown, isNumeric = false): string {
  let str = String(value ?? "");
  // Prevent CSV formula injection (=, +, -, @, tab, CR) when opened in Excel/Sheets
  if (!isNumeric && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildReportReference(totalIncomes: number, totalExpenses: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const seed = Math.floor((Math.abs(totalExpenses) + Math.abs(totalIncomes) + 71) * 997)
    .toString(16)
    .toUpperCase()
    .slice(0, 4);
  return `FT-${y}${m}-${seed || "9B3E"}`;
}

function buildReportHtml(params: ReportExportParams): string {
  const {
    periodLabel,
    currency,
    userName,
    userEmail,
    kindFilter = "all",
    totalIncomes,
    totalExpenses,
    rows,
    goals = [],
  } = params;

  const net = totalIncomes - totalExpenses;
  const savingsRate = totalIncomes > 0 ? ((totalIncomes - totalExpenses) / totalIncomes) * 100 : 0;
  const now = new Date();
  const generatedAt = `${formatDateDDMMYYYY(now)} ${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
  const reportRef = buildReportReference(totalIncomes, totalExpenses);
  const holderName = userName?.trim() || userEmail?.split("@")[0] || "Titular FinTrack";

  const expenseRows = rows.filter((r) => r.kind === "expense");
  const incomeRows = rows.filter((r) => r.kind === "income");

  const showExpenses = kindFilter === "all" || kindFilter === "expense";
  const showIncomes = kindFilter === "all" || kindFilter === "income";

  const expenseTableHtml = showExpenses
    ? `
      <div class="section">
        <table class="sec-head">
          <tr>
            <td class="sec-title">II. DETALLE DESGLOSADO DE EGRESOS</td>
            <td class="sec-meta">${expenseRows.length} ${expenseRows.length === 1 ? "transacción" : "transacciones"}</td>
          </tr>
        </table>
        ${
          expenseRows.length === 0
            ? `<div class="empty-box">No se registran operaciones de egreso en el período seleccionado.</div>`
            : `
              <table class="ledger">
                <thead>
                  <tr>
                    <th style="width:15%;">Fecha</th>
                    <th style="width:33%;">Concepto</th>
                    <th style="width:18%;">Categoría</th>
                    <th style="width:16%;">Medio Pago</th>
                    <th class="right" style="width:18%;">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  ${expenseRows
                    .map(
                      (r, idx) => `
                        <tr class="${idx % 2 === 1 ? "zebra" : ""}">
                          <td class="mono muted">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
                          <td class="desc">${escapeHtml(r.description || r.category || "Sin descripción")}</td>
                          <td><span class="pill pill-slate">${escapeHtml(r.category || "Otros")}</span></td>
                          <td class="muted">${escapeHtml(r.payment_method || "—")}</td>
                          <td class="right mono exp">-${escapeHtml(formatCurrency(r.amount, r.currency || currency))}</td>
                        </tr>`
                    )
                    .join("")}
                </tbody>
                <tfoot>
                  <tr class="ledger-foot">
                    <td colspan="4">TOTAL EGRESOS (${expenseRows.length})</td>
                    <td class="right mono exp">-${escapeHtml(formatCurrency(totalExpenses, currency))}</td>
                  </tr>
                </tfoot>
              </table>`
        }
      </div>`
    : "";

  const incomeTableHtml = showIncomes
    ? `
      <div class="section">
        <table class="sec-head">
          <tr>
            <td class="sec-title">${showExpenses ? "III." : "II."} DETALLE DESGLOSADO DE INGRESOS</td>
            <td class="sec-meta">${incomeRows.length} ${incomeRows.length === 1 ? "transacción" : "transacciones"}</td>
          </tr>
        </table>
        ${
          incomeRows.length === 0
            ? `<div class="empty-box">No se registran abonos o ingresos en el período seleccionado.</div>`
            : `
              <table class="ledger">
                <thead>
                  <tr>
                    <th style="width:15%;">Fecha</th>
                    <th style="width:33%;">Concepto</th>
                    <th style="width:18%;">Origen / Fuente</th>
                    <th style="width:16%;">Medio Acreditación</th>
                    <th class="right" style="width:18%;">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  ${incomeRows
                    .map(
                      (r, idx) => `
                        <tr class="${idx % 2 === 1 ? "zebra" : ""}">
                          <td class="mono muted">${escapeHtml(formatDateDDMMYYYY(r.date))}</td>
                          <td class="desc">${escapeHtml(r.description || r.category || "Abono a cuenta")}</td>
                          <td><span class="pill pill-emerald">${escapeHtml(r.category || "Otros")}</span></td>
                          <td class="muted">${escapeHtml(r.payment_method || "—")}</td>
                          <td class="right mono inc">+${escapeHtml(formatCurrency(r.amount, r.currency || currency))}</td>
                        </tr>`
                    )
                    .join("")}
                </tbody>
                <tfoot>
                  <tr class="ledger-foot">
                    <td colspan="4">TOTAL INGRESOS (${incomeRows.length})</td>
                    <td class="right mono inc">+${escapeHtml(formatCurrency(totalIncomes, currency))}</td>
                  </tr>
                </tfoot>
              </table>`
        }
      </div>`
    : "";

  const goalsSectionNumber = showExpenses && showIncomes ? "IV." : showExpenses || showIncomes ? "III." : "II.";
  const goalsTableHtml =
    goals.length > 0
      ? `
      <div class="section">
        <table class="sec-head">
          <tr>
            <td class="sec-title">${goalsSectionNumber} POSICIÓN DE METAS DE AHORRO</td>
            <td class="sec-meta">${goals.length} ${goals.length === 1 ? "meta activa" : "metas activas"}</td>
          </tr>
        </table>
        <table class="ledger">
          <thead>
            <tr>
              <th style="width:32%;">Meta</th>
              <th style="width:18%;">Categoría</th>
              <th style="width:18%;">Progreso</th>
              <th class="right" style="width:16%;">Ahorrado</th>
              <th class="right" style="width:16%;">Objetivo</th>
            </tr>
          </thead>
          <tbody>
            ${goals
              .map((g, idx) => {
                const current = Number(g.current_amount || 0);
                const target = Number(g.target_amount || 0);
                const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                return `
                  <tr class="${idx % 2 === 1 ? "zebra" : ""}">
                    <td class="desc">${escapeHtml(g.name)}</td>
                    <td><span class="pill pill-slate">${escapeHtml(g.category || "Ahorro")}</span></td>
                    <td>
                      <div class="prog-track"><div class="prog-fill" style="width:${pct}%; background:${pct >= 100 ? "#059669" : "#2563eb"};"></div></div>
                      <span class="mono muted" style="font-size:9px;">${pct}%</span>
                    </td>
                    <td class="right mono inc">${escapeHtml(formatCurrency(current, currency))}</td>
                    <td class="right mono">${escapeHtml(formatCurrency(target, currency))}</td>
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <style>
    @page { margin: 16mm 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 11px;
      line-height: 1.4;
    }
    .doc-header {
      border-bottom: 2px solid #94a3b8;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .top-table { width: 100%; border-collapse: collapse; }
    .brand-row { border-collapse: collapse; }
    .brand-logo { width: 28px; height: 28px; display: block; }
    .brand-name {
      font-size: 20px;
      font-weight: 900;
      letter-spacing: -0.5px;
      color: #0f172a;
      padding-left: 8px;
    }
    .brand-accent { color: #2563eb; }
    .prog-track {
      width: 100%;
      height: 5px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
      margin-bottom: 3px;
    }
    .prog-fill {
      height: 5px;
      border-radius: 999px;
    }
    .doc-title {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.2px;
      text-transform: uppercase;
      color: #0f172a;
      margin-top: 6px;
    }
    .doc-sub {
      font-size: 10px;
      color: #64748b;
      margin-top: 2px;
    }
    .ref-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 12px;
      text-align: right;
      font-family: "Courier New", Courier, monospace;
      width: 210px;
    }
    .ref-label {
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #64748b;
    }
    .ref-code {
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
      margin-top: 2px;
      letter-spacing: 0.5px;
    }
    .ref-date {
      font-size: 9px;
      color: #64748b;
      margin-top: 3px;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      border-top: 1px solid #e2e8f0;
      margin-top: 12px;
      padding-top: 10px;
    }
    .meta-table td {
      padding-top: 10px;
      padding-right: 12px;
      vertical-align: top;
    }
    .meta-label {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      color: #475569;
      margin-bottom: 2px;
    }
    .meta-val {
      font-size: 11px;
      font-weight: 600;
      color: #1e293b;
    }
    .section { margin-bottom: 18px; }
    .sec-head {
      width: 100%;
      border-collapse: collapse;
      border-bottom: 1.5px solid #94a3b8;
      margin-bottom: 8px;
    }
    .sec-head td { padding-bottom: 5px; }
    .sec-title {
      font-size: 11px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #0f172a;
    }
    .sec-meta {
      text-align: right;
      font-size: 9.5px;
      color: #64748b;
      font-family: "Courier New", Courier, monospace;
    }
    .ledger {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5px;
    }
    .ledger thead th {
      background: #f1f5f9;
      color: #334155;
      font-size: 9px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      text-align: left;
      padding: 7px 8px;
      border-top: 1px solid #cbd5e1;
      border-bottom: 1px solid #cbd5e1;
    }
    .ledger tbody td {
      padding: 7px 8px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: middle;
    }
    .ledger tbody tr.zebra td { background: #f8fafc; }
    .ledger tfoot tr.ledger-foot td {
      background: #f8fafc;
      border-top: 2px solid #94a3b8;
      border-bottom: 2px solid #94a3b8;
      padding: 8px;
      font-weight: 800;
      color: #0f172a;
      text-transform: uppercase;
      font-size: 10.5px;
    }
    .right { text-align: right !important; }
    .center { text-align: center !important; }
    .mono { font-family: "Courier New", Courier, monospace; font-variant-numeric: tabular-nums; }
    .muted { color: #64748b; }
    .desc { font-weight: 600; color: #1e293b; }
    .inc { color: #047857 !important; font-weight: 700; }
    .exp { color: #be123c !important; font-weight: 700; }
    .pill {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 600;
    }
    .pill-slate {
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #e2e8f0;
    }
    .pill-emerald {
      background: #d1fae5;
      color: #065f46;
    }
    .empty-box {
      padding: 12px;
      text-align: center;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
      color: #64748b;
      font-size: 10.5px;
    }
    .doc-footer {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      font-size: 9px;
      color: #64748b;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <table class="top-table">
      <tr>
        <td style="vertical-align:top;">
          <table class="brand-row">
            <tr>
              <td style="vertical-align:middle;"><img src="${FINTRACK_LOGO_DATA_URI}" class="brand-logo" /></td>
              <td style="vertical-align:middle;" class="brand-name">Fin<span class="brand-accent">Track</span></td>
            </tr>
          </table>
          <div class="doc-title">Estado de Cuenta y Rendición de Fondos</div>
          <div class="doc-sub">Informe consolidado de ingresos percibidos, egresos y posiciones de ahorro.</div>
        </td>
        <td style="vertical-align:top; text-align:right; width:215px;">
          <div class="ref-box">
            <div class="ref-label">Referencia Contable</div>
            <div class="ref-code">${escapeHtml(reportRef)}</div>
            <div class="ref-date">Emisión: ${escapeHtml(generatedAt)}</div>
          </div>
        </td>
      </tr>
    </table>

    <table class="meta-table">
      <tr>
        <td style="width:34%;">
          <div class="meta-label">Titular de Cuenta</div>
          <div class="meta-val">${escapeHtml(holderName)}</div>
        </td>
        <td style="width:33%;">
          <div class="meta-label">Período Consultado</div>
          <div class="meta-val">${escapeHtml(periodLabel)}</div>
        </td>
        <td style="width:33%;">
          <div class="meta-label">Correo Electrónico</div>
          <div class="meta-val mono" style="font-size:10px;">${escapeHtml(userEmail || "N/A")}</div>
        </td>
      </tr>
    </table>
  </div>

  <div class="section">
    <table class="sec-head">
      <tr>
        <td class="sec-title">I. RESUMEN EJECUTIVO Y FLUJO NETO</td>
        <td class="sec-meta">${escapeHtml(periodLabel)}</td>
      </tr>
    </table>
    <table class="ledger">
      <thead>
        <tr>
          <th>Concepto Contable</th>
          <th class="center" style="width:16%;">Oper.</th>
          <th class="right" style="width:28%;">Importe</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="desc">(+) Total Ingresos</td>
          <td class="center mono muted">${incomeRows.length}</td>
          <td class="right mono inc">+${escapeHtml(formatCurrency(totalIncomes, currency))}</td>
        </tr>
        <tr>
          <td class="desc">(-) Total Egresos</td>
          <td class="center mono muted">${expenseRows.length}</td>
          <td class="right mono exp">-${escapeHtml(formatCurrency(totalExpenses, currency))}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr class="ledger-foot">
          <td>(=) Balance Neto</td>
          <td class="center mono muted">${savingsRate.toFixed(1)}%</td>
          <td class="right mono ${net >= 0 ? "inc" : "exp"}">${net < 0 ? "-" : "+"}${escapeHtml(
            formatCurrency(Math.abs(net), currency)
          )}</td>
        </tr>
      </tfoot>
    </table>
  </div>

  ${expenseTableHtml}
  ${incomeTableHtml}
  ${goalsTableHtml}

  <div class="doc-footer">
    Documento generado electrónicamente por FinTrack · Ref. ${escapeHtml(reportRef)} · Moneda base: ${escapeHtml(currency)}
  </div>
</body>
</html>`;
}

export async function openReportPDF(params: ReportExportParams): Promise<void> {
  const html = buildReportHtml(params);

  if (Platform.OS === "android") {
    try {
      const result = await Print.printToFileAsync({ html, base64: false });
      if (result?.uri) {
        const contentUri = new File(result.uri).contentUri;
        // FLAG_GRANT_READ_URI_PERMISSION = 1 -> opens Android "Abrir con..." PDF viewer chooser
        await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
          data: contentUri,
          type: "application/pdf",
          flags: 1,
        });
        return;
      }
    } catch {
      // Fallback to native print/save dialog if no viewer handles ACTION_VIEW
    }
  }

  await Print.printAsync({ html });
}

export async function exportReportPDF(params: ReportExportParams): Promise<void> {
  return openReportPDF(params);
}

export async function shareReportPDF(params: ReportExportParams): Promise<void> {
  const html = buildReportHtml(params);
  const result = await Print.printToFileAsync({ html, base64: false });
  if (!result?.uri) {
    throw new Error("No se pudo generar el archivo PDF.");
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    await Print.printAsync({ html });
    return;
  }

  await Sharing.shareAsync(result.uri, {
    mimeType: "application/pdf",
    dialogTitle: "Compartir estado de cuenta PDF",
    UTI: "com.adobe.pdf",
  });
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
