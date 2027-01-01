"use client";

function escapeXml(value: string | number): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Exports a table as an Excel-compatible Spreadsheet (.xls) file with bold headers
 * and clean styling — zero external dependencies required.
 */
export function exportToExcel(
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const safeName = filename.endsWith(".xls") ? filename : `${filename}.xls`;
  const thead = `<tr>${headers
    .map(
      (h) =>
        `<th style="background:#0d9488;color:#ffffff;font-weight:bold;padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">${escapeXml(
          h
        )}</th>`
    )
    .join("")}</tr>`;

  const tbody = rows
    .map(
      (row, idx) =>
        `<tr style="background:${idx % 2 === 0 ? "#ffffff" : "#f8fafc"};">${row
          .map(
            (cell) =>
              `<td style="padding:6px 10px;border:1px solid #e2e8f0;font-size:12px;">${escapeXml(
                cell
              )}</td>`
          )
          .join("")}</tr>`
    )
    .join("");

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${escapeXml(title)}</title>
      </head>
      <body style="font-family:Segoe UI, Arial, sans-serif;">
        <h2 style="color:#0f172a;margin-bottom:4px;">Rapid Relief Pharmacy — ${escapeXml(title)}</h2>
        <p style="color:#64748b;font-size:11px;margin-top:0;">Generated on ${new Date().toLocaleString("en-GB")}</p>
        <table border="1" cellspacing="0" cellpadding="0">
          <thead>${thead}</thead>
          <tbody>${tbody}</tbody>
        </table>
      </body>
    </html>
  `;

  const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Opens a clean print-formatted report view ready to Save as PDF in the browser.
 */
export function exportToPDF(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  summary?: string
) {
  const win = window.open("", "_blank", "width=1024,height=720");
  if (!win) {
    alert("Please allow pop-ups for this site to export PDF reports.");
    return;
  }

  const thead = `<tr>${headers.map((h) => `<th>${escapeXml(h)}</th>`).join("")}</tr>`;
  const tbody = rows
    .map((r) => `<tr>${r.map((c) => `<td>${escapeXml(c)}</td>`).join("")}</tr>`)
    .join("");

  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Rapid Relief Pharmacy — ${escapeXml(title)}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 28px; }
          .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0d9488; padding-bottom: 12px; margin-bottom: 16px; }
          h1 { font-size: 20px; margin: 0; color: #0f172a; }
          .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
          .summary { background: #f0fdfa; border: 1px solid #99f6e4; color: #115e59; padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #0d9488; color: white; text-align: left; padding: 8px; border: 1px solid #0f766e; }
          td { padding: 7px 8px; border: 1px solid #e2e8f0; }
          tr:nth-child(even) td { background: #f8fafc; }
          .footer { margin-top: 20px; font-size: 10px; color: #94a3b8; text-align: center; }
          @media print { body { margin: 12px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>Rapid Relief Pharmacy</h1>
            <div class="sub">${escapeXml(title)}</div>
          </div>
          <div class="sub">Generated: ${new Date().toLocaleString("en-GB")}</div>
        </div>
        ${summary ? `<div class="summary">${escapeXml(summary)}</div>` : ""}
        <table>
          <thead>${thead}</thead>
          <tbody>${tbody}</tbody>
        </table>
        <div class="footer">Rapid Relief Pharmacy Management System · All values in Pakistani Rupees (PKR / Rs.)</div>
        <script>
          window.onload = function() { setTimeout(function() { window.print(); }, 200); };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}
