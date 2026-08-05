/* ============================================================
   ui.js
   Renderizado de la interfaz: lista de archivos, tabla de gastos
   y panel de reporte. No contiene lógica de negocio.
   ============================================================ */

const UI = (() => {

  const el = {
    fileInput: document.getElementById('file-input'),
    dropzone: document.getElementById('dropzone'),
    fileList: document.getElementById('file-list'),
    emptyFiles: document.getElementById('empty-files'),

    tabs: Array.from(document.querySelectorAll('.tab')),
    panels: Array.from(document.querySelectorAll('.tab-panel')),

    search: document.getElementById('search-input'),
    rubroFilter: document.getElementById('rubro-filter'),
    tableBody: document.getElementById('table-body'),
    tableCount: document.getElementById('table-count'),
    emptyTable: document.getElementById('empty-table'),

    summaryGrid: document.getElementById('summary-grid'),
    bars: document.getElementById('bars'),
    reportBody: document.getElementById('report-body'),
    emptyReport: document.getElementById('empty-report'),

    btnDescargarResumen: document.getElementById('btn-descargar-resumen'),
    btnDescargarDetalle: document.getElementById('btn-descargar-detalle'),
    btnLimpiar: document.getElementById('btn-limpiar')
  };

  function switchTab(targetId) {
    el.tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.target === targetId)));
    el.panels.forEach(p => p.classList.toggle('is-active', p.id === targetId));
  }

  function renderFileList(files) {
    el.fileList.innerHTML = '';
    if (files.length === 0) {
      el.emptyFiles.style.display = 'block';
      return;
    }
    el.emptyFiles.style.display = 'none';

    files.forEach(f => {
      const li = document.createElement('li');
      li.className = 'file-row';
      li.innerHTML = `
        <span class="file-row__name">${escapeHtml(f.nombre)}</span>
        <span class="file-row__meta">${f.filas} fila(s) leídas</span>
        <button class="file-row__remove" type="button" data-remove="${escapeHtml(f.nombre)}" aria-label="Quitar ${escapeHtml(f.nombre)}">✕</button>
      `;
      el.fileList.appendChild(li);
    });
  }

  function stampClass(rubro) {
    if (rubro === 'Sin clasificar') return 'stamp stamp--sin-clasificar';
    return 'stamp stamp--ok';
  }

  function renderTable(gastos) {
    el.tableBody.innerHTML = '';
    el.tableCount.textContent = `${gastos.length} gasto(s)`;

    if (gastos.length === 0) {
      el.emptyTable.style.display = 'block';
      return;
    }
    el.emptyTable.style.display = 'none';

    const rubros = Classifier.listRubros();
    const frag = document.createDocumentFragment();

    gastos.forEach(g => {
      const tr = document.createElement('tr');
      tr.dataset.id = g.id;

      const kwHtml = (g.palabrasClave || [])
        .map(k => `<span class="kw">${escapeHtml(k)}</span>`)
        .join('');

      tr.innerHTML = `
        <td class="col-archivo">${escapeHtml(g.archivo)}</td>
        <td class="col-fecha">${escapeHtml(g.fecha || '—')}</td>
        <td class="col-desc">
          ${escapeHtml(g.descripcion)}
          <div>${kwHtml}</div>
        </td>
        <td class="col-monto">${Report.formatMonto(g.monto)}</td>
        <td>
          <select class="rubro-select" data-id="${g.id}">
            ${rubros.map(r => `<option value="${escapeHtml(r)}" ${r === g.rubro ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
          </select>
        </td>
      `;
      frag.appendChild(tr);
    });

    el.tableBody.appendChild(frag);
  }

  function renderReport(gastos) {
    const { rows, totalGeneral, totalGastos } = Report.summarize(gastos);

    // Tarjetas resumen
    const sinClasificar = rows.find(r => r.rubro === Classifier.SIN_CLASIFICAR);
    el.summaryGrid.innerHTML = `
      <div class="summary-card">
        <div class="summary-card__label">Gastos procesados</div>
        <div class="summary-card__value">${totalGastos}</div>
      </div>
      <div class="summary-card">
        <div class="summary-card__label">Monto total</div>
        <div class="summary-card__value">${Report.formatMonto(totalGeneral)}</div>
      </div>
      <div class="summary-card">
        <div class="summary-card__label">Rubros identificados</div>
        <div class="summary-card__value">${rows.filter(r => r.rubro !== Classifier.SIN_CLASIFICAR).length}</div>
      </div>
      <div class="summary-card">
        <div class="summary-card__label">Sin clasificar</div>
        <div class="summary-card__value">${sinClasificar ? sinClasificar.cantidad : 0}</div>
      </div>
    `;

    // Barras
    const maxTotal = rows.length ? Math.max(...rows.map(r => r.total)) : 0;
    el.bars.innerHTML = rows.map(r => `
      <div class="bar-row">
        <span class="bar-row__label">${escapeHtml(r.rubro)}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${maxTotal ? (r.total / maxTotal) * 100 : 0}%"></span></span>
        <span class="bar-row__value">${Report.formatMonto(r.total)}</span>
      </div>
    `).join('');

    // Tabla de reporte
    if (rows.length === 0) {
      el.reportBody.innerHTML = '';
      el.emptyReport.style.display = 'block';
    } else {
      el.emptyReport.style.display = 'none';
      el.reportBody.innerHTML = rows.map(r => `
        <tr>
          <td><span class="${stampClass(r.rubro)}">${escapeHtml(r.rubro)}</span></td>
          <td class="num">${r.cantidad}</td>
          <td class="num">${Report.formatMonto(r.total)}</td>
          <td class="num">${r.porcentaje.toFixed(1)}%</td>
        </tr>
      `).join('');
    }

    const hasData = gastos.length > 0;
    el.btnDescargarResumen.disabled = !hasData;
    el.btnDescargarDetalle.disabled = !hasData;
  }

  function populateRubroFilter() {
    const options = ['Todos', ...Classifier.listRubros()];
    el.rubroFilter.innerHTML = options.map(r => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('');
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  return {
    el, switchTab, renderFileList, renderTable, renderReport,
    populateRubroFilter, escapeHtml
  };
})();
