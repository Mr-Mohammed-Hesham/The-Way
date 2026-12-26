/**
 * Comprehensive Data & Report Export Utilities
 * Supports CSV (with UTF-8 BOM for Arabic Excel support), true native XLSX workbooks (RTL), JSON, and Print layouts.
 */
import * as XLSX from 'xlsx';

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number | undefined | null)[][]
) {
  const bom = '\uFEFF';

  const csvContent = [
    headers.map(h => `"${String(h || '').replace(/"/g, '""')}"`).join(','),
    ...rows.map(row =>
      row.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
    )
  ].join('\r\n');

  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJSON(filename: string, data: any) {
  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
    JSON.stringify(data, null, 2)
  )}`;
  const link = document.createElement('a');
  link.setAttribute('href', jsonString);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates and downloads a true native Excel (.xlsx) workbook with RTL sheet direction.
 */
export function downloadExcelXLSX(
  filename: string,
  sheetTitle: string,
  headers: string[],
  rows: (string | number | undefined | null)[][]
) {
  const safeSheetName = (sheetTitle || 'Report').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
  const dataMatrix: (string | number)[][] = [
    headers.map(h => String(h ?? '')),
    ...rows.map(r => r.map(cell => (cell === null || cell === undefined ? '' : cell)))
  ];

  const ws = XLSX.utils.aoa_to_sheet(dataMatrix);

  // Set RTL display for Arabic Excel users
  ws['!views'] = [{ rightToLeft: true }];

  // Auto-fit column widths reasonably
  ws['!cols'] = headers.map((header, colIdx) => {
    const maxDataLen = rows.reduce((max, row) => {
      const val = String(row[colIdx] ?? '');
      return Math.max(max, val.length);
    }, String(header ?? '').length);
    return { wch: Math.min(48, Math.max(12, maxDataLen + 4)) };
  });

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);

  const dateStamp = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `${filename}_${dateStamp}.xlsx`);
}

// Keep existing callers upgraded transparently to true native .xlsx export
export function downloadExcelHTML(
  filename: string,
  sheetTitle: string,
  headers: string[],
  rows: (string | number | undefined | null)[][]
) {
  downloadExcelXLSX(filename, sheetTitle, headers, rows);
}
