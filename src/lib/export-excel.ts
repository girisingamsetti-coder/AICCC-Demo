/**
 * Export rows to an Excel-compatible .xls file with a colored maroon header row.
 * Uses HTML table format with inline styling - no external library needed.
 * Opens correctly in Microsoft Excel, Google Sheets, and LibreOffice.
 */
export async function exportToExcel(
  rows: Record<string, unknown>[],
  fileName: string,
  _sheetName = "Data",
  headers?: string[]
) {
  // Determine the header list
  const cols =
    headers && headers.length > 0
      ? headers
      : rows.length > 0
        ? Object.keys(rows[0])
        : [];

  // Build HTML table with styling
  let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">`;
  html += `<head><meta charset="UTF-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Sheet1</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head>`;
  html += `<body><table border="1"><thead><tr>`;

  // Header row with maroon background + white bold text
  for (const col of cols) {
    html += `<th style="background-color:#8B1E3F;color:#FFFFFF;font-weight:bold;text-align:center;padding:4px 8px;border:1px solid #FFFFFF;">${escapeHtml(col)}</th>`;
  }
  html += `</tr></thead><tbody>`;

  // Data rows
  for (const row of rows) {
    html += `<tr>`;
    for (const col of cols) {
      const val = row[col] ?? "";
      html += `<td style="padding:3px 8px;border:1px solid #D0D0D0;text-align:center;">${escapeHtml(String(val))}</td>`;
    }
    html += `</tr>`;
  }

  // If no data rows, add an empty row so the table isn't empty
  if (rows.length === 0) {
    html += `<tr>`;
    for (let i = 0; i < cols.length; i++) {
      html += `<td style="padding:3px 8px;border:1px solid #D0D0D0;">&nbsp;</td>`;
    }
    html += `</tr>`;
  }

  html += `</tbody></table></body></html>`;

  // Create and download the file
  const blob = new Blob([html], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${fileName}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
