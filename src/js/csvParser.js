/* ============================================================
   csvParser.js
   Parseo y generación de archivos CSV, sin librerías externas.
   Soporta:
   - Delimitador coma (,) o punto y coma (;) — detección automática
   - Campos entre comillas dobles, con comas/; y comillas escapadas ("")
   - Distintas variantes de saltos de línea (\r\n, \n)
   ============================================================ */

const CsvParser = (() => {

  /** Detecta el delimitador más probable a partir de la primera línea. */
  function detectDelimiter(sampleLine) {
    const commaCount = (sampleLine.match(/,/g) || []).length;
    const semicolonCount = (sampleLine.match(/;/g) || []).length;
    return semicolonCount > commaCount ? ';' : ',';
  }

  /** Parsea un texto CSV completo en un arreglo de filas (arreglos de strings). */
  function parseRows(text, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    // Normalizamos saltos de línea
    const src = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    for (let i = 0; i < src.length; i++) {
      const char = src[i];

      if (inQuotes) {
        if (char === '"') {
          if (src[i + 1] === '"') { field += '"'; i++; }
          else { inQuotes = false; }
        } else {
          field += char;
        }
        continue;
      }

      if (char === '"') { inQuotes = true; continue; }

      if (char === delimiter) { row.push(field); field = ''; continue; }

      if (char === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        continue;
      }

      field += char;
    }

    // última celda / fila pendiente
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows.filter(r => !(r.length === 1 && r[0].trim() === ''));
  }

  /** Normaliza un encabezado de columna: minúsculas, sin acentos, sin espacios extra. */
  function normalizeHeader(h) {
    return h
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  /**
   * Convierte texto CSV crudo en un arreglo de objetos { header: valor }.
   * Detecta encabezados automáticamente en la primera fila.
   */
  function parse(text) {
    const firstLine = text.split(/\r\n|\r|\n/).find(l => l.trim() !== '') || '';
    const delimiter = detectDelimiter(firstLine);
    const rows = parseRows(text, delimiter);

    if (rows.length === 0) return { headers: [], records: [] };

    const rawHeaders = rows[0].map(h => h.trim());
    const headers = rawHeaders.map(normalizeHeader);

    const records = rows.slice(1)
      .filter(r => r.some(cell => cell.trim() !== ''))
      .map(r => {
        const obj = {};
        headers.forEach((h, idx) => { obj[h] = (r[idx] !== undefined ? r[idx].trim() : ''); });
        return obj;
      });

    return { headers, records, rawHeaders };
  }

  /** Escapa un valor para CSV (comillas dobles cuando haga falta). */
  function escapeField(value) {
    const str = value === undefined || value === null ? '' : String(value);
    if (/[",;\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  /**
   * Genera texto CSV a partir de un arreglo de objetos.
   * columns: [{ key, label }]
   */
  function toCsv(columns, rows) {
    const headerLine = columns.map(c => escapeField(c.label)).join(',');
    const lines = rows.map(row =>
      columns.map(c => escapeField(row[c.key])).join(',')
    );
    return [headerLine, ...lines].join('\r\n');
  }

  /** Dispara la descarga de un archivo de texto en el navegador. */
  function download(filename, content, mime = 'text/csv;charset=utf-8;') {
    const bom = '\uFEFF'; // BOM para que Excel reconozca UTF-8/acentos correctamente
    const blob = new Blob([bom + content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { parse, toCsv, download, normalizeHeader };
})();
