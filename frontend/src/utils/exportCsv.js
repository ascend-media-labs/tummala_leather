export function exportToCsv(filename, rows = [], headers = []) {
  if (!rows.length) return;

  const cols = headers.length ? headers : Object.keys(rows[0]).map((k) => ({ key: k, label: k }));
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const csvLines = [
    cols.map((c) => escapeCell(c.label)).join(','),
    ...rows.map((row) =>
      cols.map((c) => escapeCell(c.getValue ? c.getValue(row) : row[c.key])).join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
