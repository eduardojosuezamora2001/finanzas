/* ============================================================
   classifier.js
   Clasifica descripciones de gastos en texto libre dentro de un
   rubro contable, mediante coincidencia de palabras clave.
   Pensado para poder ampliar el diccionario fácilmente.
   ============================================================ */

const Classifier = (() => {

  // Diccionario rubro -> palabras/fragmentos clave (en minúsculas, sin acentos)
  const DICTIONARY = {
    'Alimentación': [
      'restaurante', 'soda', 'almuerzo', 'cena', 'desayuno', 'cafeteria',
      'cafe', 'panaderia', 'supermercado', 'super', 'mercado', 'walmart',
      'automercado', 'masxmenos', 'mas x menos', 'pali', 'comida', 'catering'
    ],
    'Transporte y combustible': [
      'gasolina', 'combustible', 'diesel', 'recope', 'uber', 'didi', 'taxi',
      'peaje', 'parqueo', 'estacionamiento', 'bus', 'autobus', 'mantenimiento vehicular',
      'repuestos', 'llantas', 'lubricentro', 'taller mecanico', 'monexico', 'riteve'
    ],
    'Servicios públicos': [
      'electricidad', 'ice', 'luz', 'agua', 'aya', 'telefono', 'internet',
      'cable', 'kolbi', 'claro', 'liberty', 'factura de servicios'
    ],
    'Oficina y suministros': [
      'papeleria', 'tinta', 'toner', 'impresora', 'resma', 'utiles de oficina',
      'oficentro', 'fotocopias', 'engargolado', 'suministros', 'cartucho'
    ],
    'Salud': [
      'farmacia', 'fischel', 'medicina', 'medicamento', 'consulta medica',
      'clinica', 'hospital', 'laboratorio clinico', 'ebais', 'seguro medico', 'dental'
    ],
    'Tecnología y software': [
      'software', 'licencia', 'hosting', 'dominio', 'suscripcion', 'saas',
      'computadora', 'laptop', 'notebook', 'microsoft', 'google workspace',
      'zoom', 'adobe', 'servidor', 'nube', 'cloud'
    ],
    'Marketing y publicidad': [
      'publicidad', 'anuncio', 'marketing', 'redes sociales', 'facebook ads',
      'google ads', 'diseno grafico', 'imprenta', 'rotulacion', 'campana publicitaria'
    ],
    'Alquiler y ocupación': [
      'alquiler', 'arriendo', 'renta local', 'renta de oficina', 'condominio',
      'mantenimiento de edificio'
    ],
    'Bancario y financiero': [
      'comision bancaria', 'intereses', 'transferencia', 'mantenimiento de cuenta',
      'bccr', 'bac', 'banco nacional', 'banco popular', 'scotiabank', 'davivienda',
      'sinpe', 'cuota de prestamo'
    ],
    'Viajes y viáticos': [
      'hotel', 'vuelo', 'aerolinea', 'viaje', 'hospedaje', 'viatico',
      'alojamiento', 'boleto aereo', 'renta de auto', 'avianca', 'copa airlines'
    ],
    'Nómina y personal': [
      'planilla', 'salario', 'aguinaldo', 'ccss', 'capacitacion', 'bono', 'horas extra'
    ]
  };

  // Se compilan las palabras clave una sola vez, ordenadas de más larga a más
  // corta para que las frases compuestas (ej. "mantenimiento vehicular")
  // tengan prioridad sobre coincidencias parciales más genéricas.
  const RULES = Object.entries(DICTIONARY)
    .flatMap(([rubro, keywords]) => keywords.map(kw => ({ rubro, keyword: kw })))
    .sort((a, b) => b.keyword.length - a.keyword.length);

  const SIN_CLASIFICAR = 'Sin clasificar';

  function normalize(text) {
    return (text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Clasifica una descripción de texto libre.
   * Devuelve { rubro, palabrasClave: string[] }
   */
  function classify(description) {
    const text = normalize(description);
    if (!text) return { rubro: SIN_CLASIFICAR, palabrasClave: [] };

    const found = [];
    let rubro = null;

    for (const rule of RULES) {
      if (text.includes(rule.keyword)) {
        if (!rubro) rubro = rule.rubro;
        if (!found.includes(rule.keyword)) found.push(rule.keyword);
      }
      if (found.length >= 4) break; // suficiente evidencia, evitamos ruido
    }

    return { rubro: rubro || SIN_CLASIFICAR, palabrasClave: found };
  }

  /** Intenta extraer un monto numérico de un texto libre (respaldo si falta la columna). */
  function extractMonto(text) {
    if (!text) return null;
    const match = String(text).match(/(?:₡|\$|crc|usd)?\s?([\d]{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?)/i);
    if (!match) return null;
    const raw = match[1].replace(/\./g, '').replace(',', '.');
    const num = parseFloat(raw);
    return Number.isFinite(num) ? num : null;
  }

  function listRubros() {
    return [...Object.keys(DICTIONARY), SIN_CLASIFICAR];
  }

  return { classify, extractMonto, listRubros, SIN_CLASIFICAR };
})();
