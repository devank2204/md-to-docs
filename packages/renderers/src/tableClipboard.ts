export interface TableData {
  headers: string[];
  rows: string[][];
  alignments?: ('left' | 'center' | 'right')[];
}

/**
 * Extracts structured TableData from an HTMLTableElement.
 */
export function parseTableElement(tableEl: HTMLTableElement): TableData {
  const headers: string[] = [];
  let rows: string[][] = [];
  const alignments: ('left' | 'center' | 'right')[] = [];

  const thElements = Array.from(tableEl.querySelectorAll('thead th, thead td'));
  
  if (thElements.length > 0) {
    thElements.forEach((th) => {
      headers.push(cleanCellText(th.textContent || ''));
      alignments.push(resolveAlignment(th as HTMLElement));
    });

    const tbodyRows = Array.from(tableEl.querySelectorAll('tbody tr'));
    rows = tbodyRows.map((tr) => {
      const cells = Array.from(tr.querySelectorAll('td, th'));
      return cells.map((cell) => cleanCellText(cell.textContent || ''));
    });
  } else {
    // If no thead, use the first tr as header if multiple rows exist
    const allTrs = Array.from(tableEl.querySelectorAll('tr'));
    if (allTrs.length > 0) {
      const firstRowCells = Array.from(allTrs[0].querySelectorAll('th, td'));
      firstRowCells.forEach((cell) => {
        headers.push(cleanCellText(cell.textContent || ''));
        alignments.push(resolveAlignment(cell as HTMLElement));
      });

      rows = allTrs.slice(1).map((tr) => {
        const cells = Array.from(tr.querySelectorAll('td, th'));
        return cells.map((cell) => cleanCellText(cell.textContent || ''));
      });
    } else {
      rows = [];
    }
  }

  return { headers, rows, alignments };
}

function resolveAlignment(el: HTMLElement): 'left' | 'center' | 'right' {
  const styleAlign = el.style.textAlign?.toLowerCase();
  if (styleAlign === 'center') return 'center';
  if (styleAlign === 'right') return 'right';

  const attrAlign = el.getAttribute('align')?.toLowerCase();
  if (attrAlign === 'center') return 'center';
  if (attrAlign === 'right') return 'right';

  return 'left';
}

function cleanCellText(text: string): string {
  return text
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/\t/g, ' ')
    .trim();
}

function normalizeInput(input: TableData | HTMLTableElement): TableData {
  if (typeof HTMLElement !== 'undefined' && input instanceof HTMLElement) {
    return parseTableElement(input as HTMLTableElement);
  }
  return input as TableData;
}

/**
 * Serializes table data into Tab-Separated Values (TSV).
 * This format natively pastes into multi-cell grids in Excel, Google Sheets, and Numbers.
 */
export function serializeTableToTsv(input: TableData | HTMLTableElement): string {
  const { headers, rows } = normalizeInput(input);
  const lines: string[] = [];

  if (headers.length > 0) {
    lines.push(headers.map((h) => cleanCellText(h)).join('\t'));
  }

  for (const row of rows) {
    lines.push(row.map((c) => cleanCellText(c)).join('\t'));
  }

  return lines.join('\r\n');
}

/**
 * Serializes table data into standard RFC 4180 Comma-Separated Values (CSV).
 */
export function serializeTableToCsv(input: TableData | HTMLTableElement): string {
  const { headers, rows } = normalizeInput(input);
  const lines: string[] = [];

  const escapeCsv = (val: string): string => {
    const cleaned = val.replace(/\r\n|\r/g, '\n');
    if (cleaned.includes(',') || cleaned.includes('"') || cleaned.includes('\n')) {
      return `"${cleaned.replace(/"/g, '""')}"`;
    }
    return cleaned;
  };

  if (headers.length > 0) {
    lines.push(headers.map(escapeCsv).join(','));
  }

  for (const row of rows) {
    lines.push(row.map(escapeCsv).join(','));
  }

  return lines.join('\r\n');
}

/**
 * Serializes table data into a self-contained, beautifully styled HTML table.
 * Preserves alignments, borders, and header backgrounds when pasted into Word, Docs, or Excel.
 */
export function serializeTableToHtml(input: TableData | HTMLTableElement): string {
  const { headers, rows, alignments } = normalizeInput(input);

  const tableStyle =
    'border-collapse:collapse;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#1f2937;width:100%;margin:16px 0;';
  const thStyleBase =
    'border:1px solid #d1d5db;background-color:#f3f4f6;color:#111827;font-weight:600;padding:8px 12px;vertical-align:top;';
  const tdStyleBase =
    'border:1px solid #e5e7eb;color:#374151;padding:8px 12px;vertical-align:top;';

  const theadRows: string[] = [];
  if (headers.length > 0) {
    const ths = headers.map((h, i) => {
      const align = alignments?.[i] || 'left';
      return `<th style="${thStyleBase}text-align:${align};">${escapeHtml(h)}</th>`;
    });
    theadRows.push(`<tr>${ths.join('')}</tr>`);
  }

  const tbodyRows = rows.map((row) => {
    const tds = row.map((cell, i) => {
      const align = alignments?.[i] || 'left';
      return `<td style="${tdStyleBase}text-align:${align};">${escapeHtml(cell)}</td>`;
    });
    return `<tr>${tds.join('')}</tr>`;
  });

  const theadHtml = theadRows.length > 0 ? `<thead>${theadRows.join('')}</thead>` : '';
  const tbodyHtml = tbodyRows.length > 0 ? `<tbody>${tbodyRows.join('')}</tbody>` : '';

  return `<table style="${tableStyle}">${theadHtml}${tbodyHtml}</table>`;
}

/**
 * Serializes table data into GitHub Flavored Markdown (GFM).
 */
export function serializeTableToMarkdown(input: TableData | HTMLTableElement): string {
  const { headers, rows, alignments } = normalizeInput(input);
  if (headers.length === 0 && rows.length === 0) return '';

  const formatMdCell = (cell: string) => {
    return cell
      .replace(/\r\n|\r|\n/g, '<br />')
      .replace(/\|/g, '\\|')
      .trim();
  };

  const formattedHeaders = headers.map(formatMdCell);
  const formattedRows = rows.map((r) => r.map(formatMdCell));

  const colCount = Math.max(formattedHeaders.length, ...formattedRows.map((r) => r.length));
  const colWidths = new Array(colCount).fill(3);

  // Measure widths
  formattedHeaders.forEach((h, i) => {
    colWidths[i] = Math.max(colWidths[i], h.length);
  });
  formattedRows.forEach((r) => {
    r.forEach((cell, i) => {
      colWidths[i] = Math.max(colWidths[i], cell.length);
    });
  });

  const pad = (str: string, len: number, align: 'left' | 'center' | 'right' = 'left') => {
    if (align === 'right') return str.padStart(len, ' ');
    if (align === 'center') {
      const total = len - str.length;
      const left = Math.floor(total / 2);
      const right = total - left;
      return ' '.repeat(left) + str + ' '.repeat(right);
    }
    return str.padEnd(len, ' ');
  };

  const headerLine = `| ${formattedHeaders.map((h, i) => pad(h, colWidths[i], alignments?.[i])).join(' | ')} |`;
  const separatorLine = `| ${colWidths
    .map((w, i) => {
      const align = alignments?.[i] || 'left';
      if (align === 'center') return `:${'-'.repeat(Math.max(1, w - 2))}:`;
      if (align === 'right') return `${'-'.repeat(Math.max(2, w - 1))}:`;
      return `:${'-'.repeat(Math.max(2, w - 1))}`;
    })
    .join(' | ')} |`;

  const bodyLines = formattedRows.map(
    (row) => `| ${row.map((cell, i) => pad(cell, colWidths[i], alignments?.[i])).join(' | ')} |`
  );

  return [headerLine, separatorLine, ...bodyLines].join('\n');
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export type TableCopyFormat = 'excel' | 'csv' | 'tsv' | 'markdown';

/**
 * Copies table data to the system clipboard in the requested format.
 * - 'excel': writes multi-mime text/html + text/plain (TSV) for seamless paste into Excel/Sheets/Docs/Word.
 * - 'csv': writes RFC 4180 CSV text.
 * - 'tsv': writes TSV text.
 * - 'markdown': writes clean GFM table text.
 */
export async function copyTableToClipboard(
  input: TableData | HTMLTableElement,
  format: TableCopyFormat
): Promise<void> {
  const tableData = normalizeInput(input);
  const tsv = serializeTableToTsv(tableData);
  const csv = serializeTableToCsv(tableData);
  const html = serializeTableToHtml(tableData);
  const markdown = serializeTableToMarkdown(tableData);

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    if (format === 'excel') {
      if (typeof window !== 'undefined' && (window as any).ClipboardItem) {
        try {
          const htmlBlob = new Blob([html], { type: 'text/html' });
          const textBlob = new Blob([tsv], { type: 'text/plain' });
          const item = new (window as any).ClipboardItem({
            'text/html': htmlBlob,
            'text/plain': textBlob,
          });
          await navigator.clipboard.write([item]);
          return;
        } catch {
          // If multi-mime fails in restrictive permissions, fall back to writing plain TSV
          await navigator.clipboard.writeText(tsv);
          return;
        }
      }
      await navigator.clipboard.writeText(tsv);
      return;
    }

    if (format === 'csv') {
      await navigator.clipboard.writeText(csv);
      return;
    }

    if (format === 'tsv') {
      await navigator.clipboard.writeText(tsv);
      return;
    }

    if (format === 'markdown') {
      await navigator.clipboard.writeText(markdown);
      return;
    }
  }

  throw new Error('Clipboard API not supported in this environment');
}



/**
 * Parse bounded RFC 4180-style CSV. Quoted commas, escaped quotes and
 * embedded newlines are supported. Malformed quoting is rejected.
 */
function parseClipboardCsv(input: string, maxRows: number, maxColumns: number): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let quoteClosed = false;
  let endedWithRecordBreak = false;

  const pushCell = () => {
    row.push(cell);
    cell = '';
    quoteClosed = false;
    return row.length <= maxColumns;
  };
  const pushRow = () => {
    if (!pushCell() || rows.length >= maxRows) return false;
    rows.push(row);
    row = [];
    endedWithRecordBreak = true;
    return true;
  };

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') { cell += '"'; i += 1; }
        else { inQuotes = false; quoteClosed = true; }
      } else if (char === '\r' && input[i + 1] === '\n') {
        cell += '\n'; i += 1;
      } else cell += char;
      endedWithRecordBreak = false;
      continue;
    }

    if (quoteClosed && char !== ',' && char !== '\r' && char !== '\n') return null;
    if (char === '"') {
      if (cell.length !== 0 || quoteClosed) return null;
      inQuotes = true;
      endedWithRecordBreak = false;
    } else if (char === ',') {
      if (!pushCell()) return null;
      endedWithRecordBreak = false;
    } else if (char === '\r' || char === '\n') {
      if (char === '\r' && input[i + 1] === '\n') i += 1;
      if (!pushRow()) return null;
    } else {
      cell += char;
      endedWithRecordBreak = false;
    }
  }

  if (inQuotes) return null;
  if (!endedWithRecordBreak || row.length > 0 || cell.length > 0 || quoteClosed) {
    if (!pushRow()) return null;
  }
  if (rows.length < 2) return null;
  const columns = rows[0].length;
  if (columns < 2 || columns > maxColumns || rows.some(candidate => candidate.length !== columns)) return null;
  if (rows.filter(candidate => candidate.some(value => value.trim())).length < 2) return null;
  return rows;
}

export interface ClipboardTableResult {
  markdown: string;
  rows: number;
  columns: number;
  source: 'html' | 'tsv' | 'csv';
}

/**
 * Convert only high-confidence clipboard tables. Input is bounded before DOM parsing
 * and HTML is read as inert text through DOMParser, never inserted into the live page.
 */
export function convertClipboardTable(
  html: string,
  plainText: string,
): ClipboardTableResult | null {
  const MAX_BYTES = 100_000;
  const MAX_ROWS = 100;
  const MAX_COLUMNS = 30;
  const byteLength = (value: string) => new TextEncoder().encode(value).byteLength;
  if (byteLength(html) > MAX_BYTES || byteLength(plainText) > MAX_BYTES) return null;

  if (html && typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const table = parsed.querySelector('table');
    if (table) {
      const data = parseTableElement(table);
      const columns = data.headers.length || Math.max(0, ...data.rows.map(row => row.length));
      const rows = data.rows.length + (data.headers.length ? 1 : 0);
      if (rows >= 2 && columns >= 2 && rows <= MAX_ROWS && columns <= MAX_COLUMNS) {
        const markdown = serializeTableToMarkdown(data);
        if (markdown) return { markdown, rows, columns, source: 'html' };
      }
      return null;
    }
  }

  if (!plainText) return null;

  if (plainText.includes('\t')) {
    const lines = plainText.replace(/\r\n?/g, '\n').split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    if (lines.length >= 2 && lines.length <= MAX_ROWS) {
      const rows = lines.map(line => line.split('\t'));
      const columns = rows[0]?.length || 0;
      if (columns >= 2 && columns <= MAX_COLUMNS && rows.every(row => row.length === columns) &&
        rows.filter(row => row.some(cell => cell.trim())).length >= 2) {
        const markdown = serializeTableToMarkdown({ headers: rows[0], rows: rows.slice(1) });
        if (markdown) return { markdown, rows: rows.length, columns, source: 'tsv' };
      }
    }
  }

  if (!plainText.includes(',')) return null;
  const csvRows = parseClipboardCsv(plainText, MAX_ROWS, MAX_COLUMNS);
  if (!csvRows) return null;
  const csvMarkdown = serializeTableToMarkdown({ headers: csvRows[0], rows: csvRows.slice(1) });
  return csvMarkdown ? { markdown: csvMarkdown, rows: csvRows.length, columns: csvRows[0].length, source: 'csv' } : null;
}
