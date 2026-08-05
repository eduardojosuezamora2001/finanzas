const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("file-input");
const fileList = document.getElementById("file-list");
const emptyFiles = document.getElementById("empty-files");
const btnLimpiar = document.getElementById("btn-limpiar");
const btnDescargarResumen = document.getElementById("btn-descargar-resumen"); // NUEVO
const btnDescargarDetalle = document.getElementById("btn-descargar-detalle"); // NUEVO
const tableBody = document.getElementById("table-body"); // NUEVO
let archivos = [];
let gastos = [];
let nextId = 1;

// Alias de encabezados aceptados en los CSV (ver csvParser.js / README)
const ALIAS = {
    fecha: ["fecha", "date", "dia"],
    descripcion: ["descripcion", "detalle", "concepto", "glosa", "texto", "description", "observaciones"],
    monto: ["monto", "valor", "importe", "total", "monto_crc", "amount", "precio"]
};

function buscarColumna(headers, clave) {
    return headers.find(h => ALIAS[clave].includes(h)) || null;
}

//Abrir el explorador de archivos
dropzone.addEventListener("click", () => {
    fileInput.click();
});

//Cuando el usuario selecciona archivos
fileInput.addEventListener("change", (event) => {
    agregarArchivos(event.target.files);
});

//Función para agregar archivos (ahora async: hay que leer y procesar cada uno)
async function agregarArchivos(files) {
    for (let archivo of files) {
        if (archivo.name.endsWith(".csv")) {
            const yaExiste = archivos.some(a => a.name === archivo.name);
            if (yaExiste) continue;

            archivos.push(archivo);
            await procesarArchivo(archivo);
        }
    }
    mostrarArchivos();
    actualizarVista();
}

// Lee el contenido del archivo como texto
function leerArchivo(archivo) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(archivo, "utf-8");
    });
}

// Aquí es donde realmente se extraen los datos del CSV
async function procesarArchivo(archivo) {
    const texto = await leerArchivo(archivo);
    const { headers, records } = CsvParser.parse(texto);

    const colFecha = buscarColumna(headers, "fecha");
    const colDesc = buscarColumna(headers, "descripcion");
    const colMonto = buscarColumna(headers, "monto");

    records.forEach(rec => {
        const descripcion = colDesc ? rec[colDesc] : "";
        if (!descripcion || !descripcion.trim()) return;

        let monto = colMonto ? parseFloat(String(rec[colMonto]).replace(/[^\d.-]/g, "")) : NaN;
        if (!Number.isFinite(monto)) {
            monto = Classifier.extractMonto(descripcion) || 0;
        }

        const { rubro, palabrasClave } = Classifier.classify(descripcion);

        gastos.push({
            id: nextId++,
            archivo: archivo.name,
            fecha: colFecha ? rec[colFecha] : "",
            descripcion: descripcion.trim(),
            monto,
            rubro,
            palabrasClave
        });
    });
}

// Manda los datos a la tabla (paso 2) y al reporte (paso 3)
function actualizarVista() {
    UI.renderTable(gastos);
    UI.renderReport(gastos);
    actualizarBotonesDescarga(); // NUEVO
}

// NUEVO: activa o desactiva los botones de descarga según si hay datos
function actualizarBotonesDescarga() {
    const hayDatos = gastos.length > 0;
    btnDescargarResumen.disabled = !hayDatos;
    btnDescargarDetalle.disabled = !hayDatos;
}

// NUEVO: descarga el resumen por rubro
btnDescargarResumen.addEventListener("click", () => {
    if (gastos.length === 0) return;
    Report.descargarResumen(gastos);
});

// NUEVO: descarga el detalle clasificado (fila por fila)
btnDescargarDetalle.addEventListener("click", () => {
    if (gastos.length === 0) return;
    Report.descargarDetalle(gastos);
});

//Función para mostrar los archivos en la lista
function mostrarArchivos() {

    fileList.innerHTML = "";

    if (archivos.length === 0) {
        emptyFiles.style.display = "block";
        return;
    }

    emptyFiles.style.display = "none";

    archivos.forEach((archivo, indice) => {
        const li = document.createElement("li");
        li.className = "file-row";
        li.innerHTML = `
            <div>
                <div class="file-row__name">${archivo.name}</div>
                <div class="file-row__meta">${(archivo.size / 1024).toFixed(2)} KB</div>
            </div>
            <button class="file-row__remove" data-index="${indice}">✕</button>
        `;
        fileList.appendChild(li);
    });
}

//Función para eliminar un archivo de la lista
fileList.addEventListener("click", (event) => {
    if (event.target.classList.contains("file-row__remove")) {
        const indice = event.target.dataset.index;
        const nombreArchivo = archivos[indice].name;

        archivos.splice(indice, 1);
        gastos = gastos.filter(g => g.archivo !== nombreArchivo);

        mostrarArchivos();
        actualizarVista();
    }
});

//Función para limpiar la lista de archivos
btnLimpiar.addEventListener("click", () => {
    archivos = [];
    gastos = [];
    fileInput.value = "";
    mostrarArchivos();
    actualizarVista();
});

//Arrastre de archivos
dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("is-drag");
});

dropzone.addEventListener("dragleave", () => {
    dropzone.classList.remove("is-drag");
});

dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("is-drag");
    agregarArchivos(event.dataTransfer.files);
});
// NUEVO: cuando el contador corrige el rubro manualmente en la tabla
tableBody.addEventListener("change", (event) => {
    const select = event.target.closest(".rubro-select");
    if (!select) return;

    const id = Number(select.dataset.id);
    const gasto = gastos.find(g => g.id === id);

    if (gasto) {
        gasto.rubro = select.value;       // actualiza el dato real
        gasto.palabrasClave = [];         // ya no aplica la detección automática
        UI.renderReport(gastos);          // repinta solo el reporte (la tabla no hace falta)
    }
});