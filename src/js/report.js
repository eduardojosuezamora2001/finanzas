
const Report = (() => {
    let gastosActuales = [];
    let resumenActual = null;

    const obtenerElementos = () => {
    const elementos = {
        summaryGrid: document.getElementById("summary-grid"),
        bars: document.getElementById("bars"),
        reportBody: document.getElementById("report-body"),
        emptyReport: document.getElementById("empty-report"),
        btnDescargarResumen: document.getElementById("btn-descargar-resumen"),
        btnDescargarDetalle: document.getElementById("btn-descargar-detalle")
    };

    if (Object.values(elementos).some((elemento) => !elemento)) {
        throw new Error("No se encontraron los elementos necesarios del reporte.");
    }

    return elementos;
};

const generar = (gastosClasificados = []) => {
    const elementos = obtenerElementos();

    gastosActuales = Array.isArray(gastosClasificados)
        ? gastosClasificados.map((gasto) => ({ ...gasto }))
        : [];

    limpiar(elementos);

    elementos.btnDescargarResumen.onclick = descargarResumen;
    elementos.btnDescargarDetalle.onclick = descargarDetalle;

    if (gastosActuales.length === 0) {
        elementos.emptyReport.textContent = "No hay gastos clasificados para mostrar.";
        elementos.emptyReport.hidden = false;
        return;
    }

    resumenActual = calcularResumen(gastosActuales);

    crearTarjetas(resumenActual, elementos.summaryGrid);
    crearBarras(resumenActual.rubros, elementos.bars);
    crearTabla(resumenActual.rubros, elementos.reportBody);

    elementos.summaryGrid.hidden = false;
    elementos.bars.hidden = false;
    elementos.btnDescargarResumen.disabled = false;
    elementos.btnDescargarDetalle.disabled = false;
};

const calcularResumen = (gastos) => {
    const montoTotal = gastos.reduce((total, gasto) => {
        const monto = Number(gasto.monto);
        return total + (Number.isFinite(monto) ? monto : 0);
    }, 0);

    const grupos = new Map();

    gastos.forEach((gasto) => {
        const rubro = String(gasto.rubro || "Sin rubro").trim() || "Sin rubro";
        const monto = Number(gasto.monto);
        const montoSeguro = Number.isFinite(monto) ? monto : 0;

        if (!grupos.has(rubro)) {
            grupos.set(rubro, {
                rubro,
                cantidad: 0,
                monto: 0
            });
        }

        const grupo = grupos.get(rubro);
        grupo.cantidad += 1;
        grupo.monto += montoSeguro;
    });

    const rubros = [...grupos.values()]
        .map((grupo) => ({
            ...grupo,
            porcentaje: montoTotal > 0
                ? (grupo.monto / montoTotal) * 100
                : 0
        }))
        .sort((a, b) => b.monto - a.monto);

    return {
        cantidadGastos: gastos.length,
        montoTotal,
        cantidadRubros: rubros.length,
        promedio: gastos.length > 0 ? montoTotal / gastos.length : 0,
        rubros
    };
};

const crearTarjetas = (resumen, contenedor) => {
    const tarjetas = [
        ["Total de gastos", resumen.cantidadGastos],
        ["Monto total", formato(resumen.montoTotal)],
        ["Cantidad de rubros", resumen.cantidadRubros],
        ["Promedio por gasto", formato(resumen.promedio)]
    ];

    const fragmento = document.createDocumentFragment();

    tarjetas.forEach(([titulo, valor]) => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "summary-card";

        const etiqueta = document.createElement("span");
        etiqueta.className = "summary-card__label";
        etiqueta.textContent = titulo;

        const dato = document.createElement("strong");
        dato.className = "summary-card__value";
        dato.textContent = valor;

        tarjeta.append(etiqueta, dato);
        fragmento.appendChild(tarjeta);
    });

    contenedor.replaceChildren(fragmento);
};

const crearBarras = (rubros, contenedor) => {
    const fragmento = document.createDocumentFragment();

    rubros.forEach(({ rubro, porcentaje }) => {
        const item = document.createElement("div");
        item.className = "bar-item";

        const encabezado = document.createElement("div");
        encabezado.className = "bar-item__header";

        const nombre = document.createElement("span");
        nombre.className = "bar-item__name";
        nombre.textContent = rubro;

        const porcentajeTexto = document.createElement("span");
        porcentajeTexto.className = "bar-item__percentage";
        porcentajeTexto.textContent = `${porcentaje.toFixed(1)}%`;

        const pista = document.createElement("div");
        pista.className = "bar-item__track";

        const barra = document.createElement("div");
        barra.className = "bar-item__fill";
        barra.style.width = `${Math.min(Math.max(porcentaje, 0), 100)}%`;

        encabezado.append(nombre, porcentajeTexto);
        pista.appendChild(barra);
        item.append(encabezado, pista);
        fragmento.appendChild(item);
    });

    contenedor.replaceChildren(fragmento);
};

const crearTabla = (rubros, cuerpoTabla) => {
    const fragmento = document.createDocumentFragment();

    rubros.forEach(({ rubro, cantidad, monto, porcentaje }) => {
        const fila = document.createElement("tr");

        const valores = [
            rubro,
            cantidad,
            formato(monto),
            `${porcentaje.toFixed(1)}%`
        ];

        valores.forEach((valor) => {
            const celda = document.createElement("td");
            celda.textContent = valor;
            fila.appendChild(celda);
        });

        fragmento.appendChild(fila);
    });

    cuerpoTabla.replaceChildren(fragmento);
};

const descargarResumen = () => {
    if (!resumenActual || resumenActual.rubros.length === 0) {
        return;
    }

    const filas = [
        ["Rubro", "Cantidad", "Monto"],
        ...resumenActual.rubros.map(({ rubro, cantidad, monto }) => [
            rubro,
            cantidad,
            monto
        ])
    ];

    descargar(filas, "resumen_rubros.csv");
};

const descargarDetalle = () => {
    if (gastosActuales.length === 0) {
        return;
    }

    const filas = [
        ["Archivo", "Fecha", "Descripción", "Monto", "Rubro"],
        ...gastosActuales.map((gasto) => [
            gasto.archivo || "",
            gasto.fecha || "",
            gasto.descripcion || "",
            Number.isFinite(Number(gasto.monto)) ? Number(gasto.monto) : 0,
            gasto.rubro || "Sin rubro"
        ])
    ];

    descargar(filas, "detalle_clasificado.csv");
};

const descargar = (filas, nombreArchivo) => {
    const escaparCSV = (valor) => {
        const texto = String(valor ?? "");

        if (/[",\r\n]/.test(texto)) {
            return `"${texto.replace(/"/g, '""')}"`;
        }

        return texto;
    };

    const contenido = `\uFEFF${filas
        .map((fila) => fila.map(escaparCSV).join(","))
        .join("\n")}`;

    const blob = new Blob([contenido], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = nombreArchivo;
    enlace.click();

    setTimeout(() => URL.revokeObjectURL(url), 0);
};

const limpiar = (elementos = obtenerElementos()) => {
    resumenActual = null;

    elementos.summaryGrid.replaceChildren();
    elementos.bars.replaceChildren();
    elementos.reportBody.replaceChildren();

    elementos.summaryGrid.hidden = true;
    elementos.bars.hidden = true;
    elementos.emptyReport.hidden = true;
    elementos.emptyReport.textContent = "";

    elementos.btnDescargarResumen.disabled = true;
    elementos.btnDescargarDetalle.disabled = true;
};

const formato = (monto) => {
    const valor = Number(monto);
    const montoSeguro = Number.isFinite(valor) ? valor : 0;

    return `₡${montoSeguro.toLocaleString("es-CR")}`;
};

return {
    generar,
    calcularResumen,
    crearTarjetas,
    crearBarras,
    crearTabla,
    descargarResumen,
    descargarDetalle,
    descargar,
    limpiar,
    formato
};
})();