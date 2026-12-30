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

export function exportToExcel(filename, rows = [], headers = []) {
  if (!rows.length) return;

  const cols = headers.length ? headers : Object.keys(rows[0]).map((k) => ({ key: k, label: k }));
  const escapeHtml = (val) =>
    String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const headerCells = cols.map((c) => `<th>${escapeHtml(c.label)}</th>`).join('');
  const bodyRows = rows
    .map(
      (row) =>
        `<tr>${cols
          .map((c) => `<td>${escapeHtml(c.getValue ? c.getValue(row) : row[c.key])}</td>`)
          .join('')}</tr>`
    )
    .join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  link.click();
  URL.revokeObjectURL(url);
}
