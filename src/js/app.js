const dropzone = document.getElementById("dropzone");
const fileInput = document.getElementById("file-input");
const fileList = document.getElementById("file-list");
const emptyFiles = document.getElementById("empty-files");
const btnLimpiar = document.getElementById("btn-limpiar");

let archivos = [];

//Abrir el explorador de archivos
dropzone.addEventListener("click", () => {
    fileInput.click();
});

//Cuando el usuario selecciona archivos
fileInput.addEventListener("change", (event) => {
    agregarArchivos(event.target.files);
});

//Función para agregar archivos
function agregarArchivos(files) {
    for (let archivo of files) {
        if (archivo.name.endsWith(".csv")) {
            archivos.push(archivo);
        }
    }
    mostrarArchivos();
}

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
                <div class="file-row__meta">
                    ${(archivo.size / 1024).toFixed(2)} KB
                </div>
            </div>

            <button
                class="file-row__remove"
                data-index="${indice}">
                ✕
            </button>
        `;

        fileList.appendChild(li);

    });
}

//Función para eliminar un archivo de la lista
fileList.addEventListener("click", (event) => {

    if (event.target.classList.contains("file-row__remove")) {

        const indice = event.target.dataset.index;

        archivos.splice(indice, 1);

        mostrarArchivos();

    }

});

//Función para limpiar la lista de archivos
btnLimpiar.addEventListener("click", () => {

    archivos = [];

    fileInput.value = "";

    mostrarArchivos();

});

//Función para manejar el arrastre de archivos
dropzone.addEventListener("dragover", (event) => {

    event.preventDefault();

    dropzone.classList.add("is-drag");

});

//Función para manejar cuando el usuario deja de arrastrar archivos
dropzone.addEventListener("dragleave", () => {

    dropzone.classList.remove("is-drag");

});

//Función para manejar cuando el usuario suelta los archivos en la zona de arrastre
dropzone.addEventListener("drop", (event) => {

    event.preventDefault();

    dropzone.classList.remove("is-drag");

    agregarArchivos(event.dataTransfer.files);

});

