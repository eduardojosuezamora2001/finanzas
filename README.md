# Clasificador de Gastos por Rubro

Herramienta 100% front-end (HTML, CSS y JavaScript puro, sin frameworks ni
dependencias) para que un contador cargue reportes de gastos en CSV,
extraiga automáticamente el rubro contable a partir de la descripción en
texto libre, y descargue un reporte listo para el cierre.

Todo el procesamiento ocurre en el navegador. Ningún archivo se sube a
internet ni pasa por un servidor.

## Requisitos

Ninguno. No necesita instalación, `npm`, ni servidor local.
Solo un navegador moderno (Chrome, Edge, Firefox).

## Cómo usarlo

1. Descomprime este proyecto.
2. Abre `src/pages/index.html` haciendo doble clic (o "Abrir con" tu
   navegador).
3. **Paso 1 — Cargar**: arrastra uno o varios archivos `.csv`, o haz clic
   para elegirlos desde tu computadora.
4. **Paso 2 — Clasificar**: revisa la tabla con el rubro detectado y las
   palabras clave que lo originaron. Si algún gasto quedó mal clasificado
   o como "Sin clasificar", corrígelo con el selector de esa fila.
5. **Paso 3 — Reporte**: revisa el resumen por rubro (cantidad, monto
   total y % del total) y descarga:
   - **Resumen por rubro** (`.csv`) — una fila por rubro, con totales.
   - **Detalle clasificado** (`.csv`) — cada gasto individual con el
     rubro y las palabras clave detectadas.

## Estructura del proyecto

```
proyecto/
├── src/
│   ├── pages/
│   │   └── index.html        # Página única de la aplicación
│   ├── js/
│   │   ├── csvParser.js      # Lectura y escritura de archivos CSV
│   │   ├── classifier.js     # Diccionario y motor de clasificación por rubro
│   │   ├── report.js         # Cálculo de totales y generación del reporte
│   │   ├── ui.js             # Renderizado de tabla, resumen y gráfico de barras
│   │   └── app.js            # Controlador: estado, eventos y orquestación
│   └── styles/
│       └── main.css          # Estilos (tema "libro mayor")
├── muestras/                 # 5 archivos CSV de prueba
│   ├── gastos_enero_2026.csv
│   ├── gastos_febrero_2026.csv
│   ├── gastos_marzo_2026.csv
│   ├── gastos_viajes_2026.csv
│   └── gastos_mixtos_dificiles.csv
└── README.md
```

## Formato de CSV esperado

El archivo debe tener encabezados en la primera fila. Se reconocen
automáticamente estos nombres de columna (sin importar mayúsculas ni
acentos):

| Dato        | Encabezados aceptados                                              |
|-------------|----------------------------------------------------------------------|
| Fecha       | `fecha`, `date`, `dia`                                               |
| Descripción | `descripcion`, `detalle`, `concepto`, `glosa`, `texto`, `description`, `observaciones` |
| Monto       | `monto`, `valor`, `importe`, `total`, `monto_crc`, `amount`, `precio` |

El separador (`,` o `;`) se detecta automáticamente, y también se
admiten campos entre comillas que contengan comas (por ejemplo:
`"Reunión, incluye almuerzo"`).

Si una fila no trae columna de monto o el valor no es numérico, la
aplicación intenta extraer un monto desde el propio texto de la
descripción como respaldo.

## Archivos de prueba incluidos

En la carpeta `muestras/` hay 5 CSV para probar la aplicación:

1. **gastos_enero_2026.csv** — gastos generales de un mes típico.
2. **gastos_febrero_2026.csv** — gastos generales, mismo formato.
3. **gastos_marzo_2026.csv** — gastos generales, mismo formato.
4. **gastos_viajes_2026.csv** — enfocado en viajes y viáticos.
5. **gastos_mixtos_dificiles.csv** — casos límite a propósito: separador
   `;`, encabezados distintos (`Detalle`/`Importe`), texto entre comillas
   con comas, y descripciones ambiguas que caen en "Sin clasificar" para
   probar la corrección manual.

Cárgalos todos juntos en el paso 1 para ver cómo se combinan varios
archivos en una sola tabla y reporte.

## Cómo funciona la clasificación

`src/js/classifier.js` contiene un diccionario de rubros con palabras
clave típicas (por ejemplo `Transporte y combustible` incluye
"gasolina", "recope", "uber", "peaje", etc.). Cada descripción se
normaliza (minúsculas, sin acentos) y se compara contra el diccionario;
el primer rubro con coincidencia se asigna, y las palabras encontradas
quedan visibles como referencia.

Para ajustar la clasificación a la nomenclatura contable de un cliente
específico, basta con editar el objeto `DICTIONARY` en
`src/js/classifier.js`: agregar, quitar o mover palabras clave entre
rubros, o añadir un rubro nuevo con su propia lista de palabras.

## Privacidad

No hay llamadas a APIs externas ni almacenamiento remoto. Los CSV
cargados solo existen en la memoria del navegador mientras la pestaña
está abierta; al cerrarla, los datos se pierden (por eso conviene
descargar el reporte antes de cerrar).
