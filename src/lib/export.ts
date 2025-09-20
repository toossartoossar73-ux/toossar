export function exportToCSV<T extends object>(data: T[], filename: string) {
  if (data.length === 0) {
    console.warn("No data to export.");
    return;
  }

  // Flatten complex objects for CSV
  const flattenedData = data.map(row => {
    const flatRow: { [key: string]: any } = {};
    for (const key in row) {
      if (typeof row[key] === 'object' && row[key] !== null) {
        // Example for customer/supplier objects: just take the name
        if ('name' in (row[key] as object)) {
          flatRow[key] = (row[key] as { name: string }).name;
        } else {
          flatRow[key] = JSON.stringify(row[key]);
        }
      } else {
        flatRow[key] = row[key];
      }
    }
    return flatRow;
  });

  const headers = Object.keys(flattenedData[0]);
  const csvRows = [
    headers.join(','),
    ...flattenedData.map(row =>
      headers
        .map(header => {
          const value = row[header];
          const stringValue = value === null || value === undefined ? '' : String(value);
          // Escape commas and quotes
          if (/[",\n]/.test(stringValue)) {
            return `"${stringValue.replace(/"/g, '""')}"`;
          }
          return stringValue;
        })
        .join(',')
    ),
  ];

  const csvString = csvRows.join('\n');
  const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' }); // Add BOM for Excel
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('hidden', '');
  a.setAttribute('href', url);
  a.setAttribute('download', filename);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
