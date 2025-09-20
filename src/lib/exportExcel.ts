// Dynamic loader for xlsx to avoid hard dependency at build time
async function loadXLSX(): Promise<any | null> {
  try {
    // @ts-ignore - dynamic import without type declarations
    const mod = await import('xlsx');
    return (mod as any)?.default ?? (mod as any);
  } catch (err) {
    console.error('xlsx import failed:', err);
    return null;
  }
}

// Create a sheet from an array of objects with auto headers
function sheetFromData<T extends object>(XLSX: any, data: T[], sheetName: string) {
  const ws = XLSX.utils.json_to_sheet(data);
  // Auto-width calculation
  const headers = Object.keys(data[0] || {});
  const colWidths = headers.map((h) => ({
    wch: Math.max(
      h.length + 2,
      ...data.map((r: any) => String(r[h] ?? '').length + 2)
    ),
  }));
  (ws as any)['!cols'] = colWidths;
  return { ws, sheetName };
}

// Export a single dataset to an .xlsx file (dynamic import)
export async function exportOneToExcel<T extends object>(
  data: T[],
  filename: string,
  sheetName = 'Données'
) {
  if (!data || data.length === 0) return;
  const XLSX = await loadXLSX();
  if (!XLSX) {
    alert('Fonction Excel indisponible. Installez xlsx: npm i xlsx');
    return;
  }
  const wb = XLSX.utils.book_new();
  const { ws } = sheetFromData(XLSX, data, sheetName);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

// Export multiple datasets as separate sheets (dynamic import)
export async function exportMultiToExcel(
  datasets: { name: string; rows: any[] }[],
  filename: string
) {
  const XLSX = await loadXLSX();
  if (!XLSX) {
    alert('Fonction Excel indisponible. Installez xlsx: npm i xlsx');
    return;
  }
  const wb = XLSX.utils.book_new();
  for (const ds of datasets) {
    if (!ds.rows || ds.rows.length === 0) continue;
    const { ws } = sheetFromData(XLSX, ds.rows, ds.name);
    const safeName = (ds.name || 'Sheet').substring(0, 28) || 'Sheet';
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}