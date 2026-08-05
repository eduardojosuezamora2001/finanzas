/* ============================================================
   report.js
   Agrega los gastos clasificados por rubro y arma los CSV
   descargables (resumen y detalle).
   ============================================================ */

const Report = (() => {

  const currencyFmt = new Intl.NumberFormat('es-CR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  /** Recibe el arreglo de gastos clasificados y devuelve el resumen por rubro. */
  function summarize(gastos) {
    const map = new Map();
    let totalGeneral = 0;

    gastos.forEach(g => {
      const monto = Number(g.monto) || 0;
      totalGeneral += monto;
      if (!map.has(g.rubro)) map.set(g.rubro, { rubro: g.rubro, cantidad: 0, total: 0 });
      const entry = map.get(g.rubro);
      entry.cantidad += 1;
      entry.total += monto;
    });

    const rows = Array.from(map.values()).map(r => ({
      ...r,
      porcentaje: totalGeneral > 0 ? (r.total / totalGeneral) * 100 : 0
    }));

    rows.sort((a, b) => b.total - a.total);

    return { rows, totalGeneral, totalGastos: gastos.length };
  }

  function formatMonto(n) {
    return currencyFmt.format(Number(n) || 0);
  }

  /** Construye y descarga el CSV de resumen por rubro. */
  function descargarResumen(gastos, nombreArchivo = 'reporte_resumen_por_rubro.csv') {
    const { rows, totalGeneral, totalGastos } = summarize(gastos);

    const columns = [
      { key: 'rubro', label: 'Rubro' },
      { key: 'cantidad', label: 'Cantidad de gastos' },
      { key: 'total', label: 'Monto total' },
      { key: 'porcentaje', label: '% del total' }
    ];

    const rowsForCsv = rows.map(r => ({
      rubro: r.rubro,
      cantidad: r.cantidad,
      total: r.total.toFixed(2),
      porcentaje: r.porcentaje.toFixed(1) + '%'
    }));

    rowsForCsv.push({
      rubro: 'TOTAL GENERAL',
      cantidad: totalGastos,
      total: totalGeneral.toFixed(2),
      porcentaje: '100.0%'
    });

    const csv = CsvParser.toCsv(columns, rowsForCsv);
    CsvParser.download(nombreArchivo, csv);
  }

  /** Construye y descarga el CSV con el detalle clasificado de cada gasto. */
  function descargarDetalle(gastos, nombreArchivo = 'detalle_gastos_clasificados.csv') {
    const columns = [
      { key: 'archivo', label: 'Archivo de origen' },
      { key: 'fecha', label: 'Fecha' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'monto', label: 'Monto' },
      { key: 'rubro', label: 'Rubro' },
      { key: 'palabrasClave', label: 'Palabras clave detectadas' }
    ];

    const rowsForCsv = gastos.map(g => ({
      archivo: g.archivo,
      fecha: g.fecha || '',
      descripcion: g.descripcion,
      monto: (Number(g.monto) || 0).toFixed(2),
      rubro: g.rubro,
      palabrasClave: (g.palabrasClave || []).join(' | ')
    }));

    const csv = CsvParser.toCsv(columns, rowsForCsv);
    CsvParser.download(nombreArchivo, csv);
  }

  return { summarize, formatMonto, descargarResumen, descargarDetalle };
})();
