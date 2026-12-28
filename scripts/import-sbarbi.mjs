import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { normalizeSayingText } from "./import-wikiquote.mjs";

// Sbarbi, «Diccionario de refranes, adagios, proverbios, modismos,
// locuciones y frases proverbiales de la lengua española» (Madrid, 1922,
// obra póstuma; autor fallecido en 1910, dominio público en España).
// La extracción parte de los escaneos de Internet Archive (ejemplares de
// la University of Toronto) y de su OCR ABBYY en formato DjVu XML, que
// conserva las coordenadas de cada línea. La tipografía del diccionario
// distingue por sangría la palabra clave, el refrán y su glosa, y el
// parser usa esa sangría en vez de adivinar por el texto. No se copia el
// prólogo ni el material editorial de la edición de 1922, solo las
// entradas y glosas de Sbarbi. La transcripción de gr-gnome.eu no se usa:
// su licencia aparente (CC BY-NC) y su base de datos estructurada no son
// compatibles con la reutilización en bloque.
const USER_AGENT = "Refranero catalog import (https://github.com/yacosta738/refranero)";
// El catálogo se trocea en cinco archivos (data/sbarbi-1.json …
// sbarbi-5.json) para que ningún archivo supere los límites de subida
// de la herramienta de publicación; el contenido es el mismo conjunto
// ordenado, partido en trozos consecutivos.
export const OUTPUT_PARTS = 5;
const outputPath = (part) =>
  fileURLToPath(new URL(`../data/sbarbi-${part}.json`, import.meta.url));
const EXISTING_CATALOGS = [
  "seed.json",
  "wiktionary.json",
  "cervantesvirtual.json",
  "wikiquote.json",
  "wikcionario.json",
];

// Rango de hojas escaneadas (1-based, como los OBJECT del DjVu XML) que
// contiene el diccionario: tomo I, páginas impresas 1-543 (A-LL); tomo II,
// M-Z más el apéndice A-Z (páginas impresas 481-517). Se excluyen las
// hojas de portada, prólogo y la nota introductoria del apéndice.
export const VOLUMES = [
  { id: "diccionarioderef01sbaruoft", firstLeaf: 25, lastLeaf: 567, appendixFromLeaf: null },
  { id: "diccionarioderef02sbaruoft", firstLeaf: 11, lastLeaf: 523, appendixFromLeaf: 487 },
];
const SKIPPED_LEAVES = new Set(["diccionarioderef02sbaruoft:485", "diccionarioderef02sbaruoft:486"]);

// Sangrías relativas de la composición a dos columnas (píxeles a 400 dpi):
// palabra clave, inicio de refrán, continuación e inicio de glosa.
const BAND_STEP = 47;
const BAND_TOLERANCE = 22;
const HEADER_MAX_Y = 210;

const HEADING_PATTERN = /^[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ \-]{0,34}\.?\s*[—–-]/;
const HEADING_SPLIT = /^([A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ \-]{0,34}?)\.?\s*[—–-]\s*(.*)$/;
const GLOSS_STARTER =
  /^(Dícese|Dicese|Dase a entender|Da a entender|Indica|Denota|Expresa|Manifiesta|Advierte|Aplícase|Aplicase|Se aplica|Se dice|Reprende|Enseña|Moteja|Alude|Pondera|Aconseja|Censúrase|Refiérese|Se refiere|Quiere decir|Significa|Modo de|Frase|Locución|Expresión|Especie de|Tratándose|Úsase|Usase|Equivale|Entiéndese|Llámase)/i;
const INLINE_GLOSS =
  /([.!?])\s+(Dícese|Dicese|Dase a entender|Da a entender|Indica|Denota|Expresa|Manifiesta|Advierte|Aplícase|Se aplica|Se dice|Reprende|Enseña|Moteja|Alude|Pondera|Aconseja|Censúrase|Refiérese|Se refiere|Quiere decir|Significa|Modo de|Frase proverbial|Locución|Expresión|Especie de|Tratándose|Úsase|Equivale a|Entiéndese|Llámase|Encarece|El que|La que|Los que|Las que|Quien)\b/;
const CROSS_REFERENCE = /\s*[—–-]\s*([VY]\.|Véase|Vease)\s+[\s\S]*$/;

// Correcciones OCR conservadoras y frecuentes en estos escaneos: la «y»
// leída como «v», la «m/n» partida como «?i/?n» y palabras concretas.
const OCR_FIXES = [
  [/\bv\b/g, "y"],
  [/£\//g, "El"],
  [/¿\//g, "el "],
  [/\bfio\b/g, "no"],
  [/\bkay\b/g, "hay"],
  [/¿ay\b/g, "hay"],
  [/\bEfi\b/g, "En"],
  [/\bcotno\b/g, "como"],
  [/\bco\?no\b/g, "como"],
  [/\be\?i\b/g, "en"],
  [/\bu\?i\b/g, "un"],
  [/\bu\?ia\b/g, "una"],
  [/\bquie\?i\b/g, "quien"],
  [/\bQuie\?i\b/g, "Quien"],
  [/\bJua\?i\b/g, "Juan"],
  [/\bbue\?i\b/g, "buen"],
  [/\bho\?nbre\b/g, "hombre"],
  [/\bsie\?npre\b/g, "siempre"],
  [/\bla\?nadre\b/g, "la madre"],
  [/\bla\?nujer\b/g, "la mujer"],
  [/\bca\?ita\b/g, "canta"],
  [/\ba\?ites\b/g, "antes"],
  [/\bpo\?ie\b/g, "pone"],
  [/\bvie\?ie\b/g, "viene"],
  [/\{Qué/g, "¿Qué"],
  [/\{quién/g, "¿quién"],
  [/¡ara\b/g, "para"],
  [/,+/g, ","],
  // Marcador de apéndice («*») y signos de apertura mal leídos al inicio.
  // El signo de cierre manda: «iQué tal?» es interrogación y «iQué buen
  // manjar!» exclamación, aunque el OCR leyera igual la apertura. Por eso
  // las reglas interrogativas exigen «?» de cierre (con lookahead al
  // resto de la cadena) y van antes que las exclamativas genéricas.
  [/^[-*]\s*/, ""],
  [/^[cflr]-\s*(?=[A-ZÁÉÍÓÚÑÜ](?:[^.!?…]|\.{2,})*\?)/, "¿"],
  [/^[fij]\s+(?=Qué|Quién|Cuándo|Cómo|Dónde|Cuál|Cuánto)/, "¿"],
  [/^[ij](?=(?:Qué|Quién|Cuándo|Cómo|Dónde|Cuál|Cuánto)(?:[^.!?…]|\.{2,})*\?)/, "¿"],
  [/^[fij]\s+(?=[A-ZÁÉÍÓÚÑÜ])/, "¡"],
  [/^[ij](?=[A-ZÁÉÍÓÚÑÜ])/, "¡"],
  [/^[ait]SV\b/, "Si"],
  [/\biV[abo]\b/g, "No"],
  [/^iW/, "Ni "],
  [/^írsele\b/, "Írsele"],
  [/^lodo(s)?\b/, "Todo$1"],
  [/^lener\b/, "Tener"],
  [/^locar(le)?\b/, "Tocar$1"],
  [/^lomar\b/, "Tomar"],
  [/\bmds\b/g, "más"],
];

/** @param {string} value @returns {string} */
function decodeXml(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&");
}

/**
 * Extrae las líneas con coordenadas de un DjVu XML de Internet Archive.
 * @param {string} xml
 * @param {{ id: string, firstLeaf: number, lastLeaf: number }} volume
 * @returns {{ x0: number, x1: number, y: number, text: string, leaf: number, volume: string }[][]}
 *   Una lista de líneas por hoja del diccionario.
 */
export function parseDjvuXml(xml, volume) {
  const pages = [];
  const objects = xml.split("<OBJECT").slice(1);
  objects.forEach((object, index) => {
    const leaf = index + 1;
    if (leaf < volume.firstLeaf || leaf > volume.lastLeaf) return;
    if (SKIPPED_LEAVES.has(`${volume.id}:${leaf}`)) return;
    const lines = [];
    for (const lineMatch of object.matchAll(/<LINE>([\s\S]*?)<\/LINE>/g)) {
      const words = [...lineMatch[1].matchAll(/<WORD coords="(\d+),(\d+),(\d+),(\d+)"[^>]*>([^<]*)<\/WORD>/g)];
      if (words.length === 0) continue;
      const text = words
        .map((word) => decodeXml(word[5]).trim())
        .filter(Boolean)
        .join(" ");
      if (!text) continue;
      lines.push({
        x0: Number(words[0][1]),
        y: Number(words[0][2]),
        x1: Math.max(...words.map((word) => Number(word[3]))),
        text,
        leaf,
        volume: volume.id,
      });
    }
    if (lines.length > 0) pages.push(lines);
  });
  return pages;
}

/** @param {number} x0 @param {number} base @returns {number} */
function bandOf(x0, base) {
  let band = 0;
  for (let candidate = 1; candidate < 4; candidate += 1) {
    if (Math.abs(x0 - (base + BAND_STEP * candidate)) < Math.abs(x0 - (base + BAND_STEP * band))) {
      band = candidate;
    }
  }
  return Math.abs(x0 - (base + BAND_STEP * band)) <= BAND_TOLERANCE ? band : 2;
}

/**
 * Ajusta la sangría base de una columna: la fase que mejor encaja con la
 * rejilla de cuatro sangrías y con el patrón textual esperado en cada una
 * (palabra clave en mayúsculas, refrán con mayúscula inicial, glosa con
 * verbo típico de glosa). Sin ese patrón la rejilla es ambigua en pasos
 * de una sangría en columnas sin palabra clave.
 * @param {{ x0: number, text: string }[]} lines @returns {number}
 */
function fitColumnBase(lines) {
  const minX = Math.min(...lines.map((line) => line.x0));
  let bestScore = -Infinity;
  let bestBase = minX;
  for (let base = minX - 170; base < minX + 40; base += 1) {
    let score = 0;
    for (const line of lines) {
      const band = bandOf(line.x0, base);
      const distance = Math.abs(line.x0 - (base + BAND_STEP * band));
      if (distance > BAND_TOLERANCE) continue;
      score += 2 - distance / BAND_TOLERANCE;
      if (band === 0) score += HEADING_PATTERN.test(line.text) ? 6 : -3;
      else if (band === 1) score += /^[A-ZÁÉÍÓÚÑÜ¡¿«]/.test(line.text) ? 1.5 : -2;
      else if (band === 3) {
        score += GLOSS_STARTER.test(line.text) ? 3 : /^[A-ZÁÉÍÓÚÑÜ]/.test(line.text) ? 0.5 : -1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestBase = base;
    }
  }
  return bestBase;
}

/**
 * Clasifica las líneas de una hoja en las cuatro sangrías, columna a
 * columna (izquierda y después derecha), descartando el encabezado
 * corriente con la palabra clave y el número de página.
 * @param {{ x0: number, x1: number, y: number, text: string, leaf: number, volume: string }[]} pageLines
 * @param {number} pageWidth
 * @returns {{ band: number, text: string, leaf: number, volume: string }[]}
 */
// Encabezado corriente («APÉNDICE», «HISTORIA» sin punto: los encabezados
// reales de palabra clave llevan punto) o folio suelto («— 454 —») en la
// franja superior. Si entran en el ajuste de sangrías, una sola línea con
// x0 anómalo desplaza la rejilla de toda la columna y las entradas se
// fusionan en la glosa anterior.
const RUNNING_HEAD = /^[A-ZÁÉÍÓÚÑÜ]+(?: [A-ZÁÉÍÓÚÑÜ]+)?$/;
const FOLIO = /^[—–-]?\s*\d{1,4}\s*[—–-]?$/;
const FOOTNOTE_MARKER = /^\(\d+\)\s/;
const FOOTNOTE_MIN_Y = 2800;

export function classifyPageLines(pageLines, pageWidth) {
  const body = pageLines.filter((line) => {
    if (line.y < HEADER_MAX_Y) return false;
    if (line.y < 260 && (RUNNING_HEAD.test(line.text.trim()) || FOLIO.test(line.text.trim()))) {
      return false;
    }
    return true;
  });
  const sides = [[], []];
  for (const line of body) {
    sides[(line.x0 + line.x1) / 2 < pageWidth / 2 ? 0 : 1].push(line);
  }
  const classified = [];
  for (const sideLines of sides) {
    if (sideLines.length < 3) continue;
    sideLines.sort((left, right) => left.y - right.y);
    // Bloque de nota al pie al final de la columna: el marcador «(1)» y
    // sus continuaciones (y mayor, x0 cercano) no son entradas.
    let footnoteX = null;
    const kept = sideLines.filter((line) => {
      if (line.y > FOOTNOTE_MIN_Y && FOOTNOTE_MARKER.test(line.text.trim())) {
        footnoteX = line.x0;
        return false;
      }
      if (footnoteX !== null && line.y > FOOTNOTE_MIN_Y && Math.abs(line.x0 - footnoteX) <= 80) {
        return false;
      }
      return true;
    });
    // Sin segundo mínimo: una columna escasa (dos líneas de cuerpo y el
    // marcador de nota) ya pasó el mínimo de tres antes del filtro, y
    // descartar lo que queda perdería entradas reales. fitColumnBase
    // procesa una o dos líneas sin problema.
    if (kept.length === 0) continue;
    const base = fitColumnBase(kept);
    for (const line of kept) {
      classified.push({ band: bandOf(line.x0, base), text: line.text, leaf: line.leaf, volume: line.volume });
    }
  }
  return classified;
}

/** @param {string[]} parts @returns {string} */
function joinLines(parts) {
  let joined = "";
  for (const part of parts) {
    const text = part.trim();
    if (!text) continue;
    if (joined.endsWith("-") && /^[a-záéíóúñü]/.test(text)) {
      // Guion de partición silábica a fin de línea.
      joined = joined.slice(0, -1) + text;
    } else {
      joined = joined ? `${joined} ${text}` : text;
    }
  }
  return joined.replace(/\s+/g, " ").trim();
}

/**
 * Convierte las líneas clasificadas en entradas crudas (refrán + glosa)
 * siguiendo la máquina de estados de sangrías. Una línea que continúa una
 * palabra partida con guion nunca abre entrada ni glosa nueva, aunque el
 * salto de columna la clasifique en otra sangría.
 * @param {{ band: number, text: string, leaf: number, volume: string }[]} lines
 * @returns {{ keyword: string | null, text: string, meaning: string, leaf: number, volume: string }[]}
 */
export function extractRawEntries(lines) {
  const entries = [];
  let keyword = null;
  let current = null;
  const flush = () => {
    if (current) entries.push(current);
    current = null;
  };
  const start = (line, saying) => {
    flush();
    current = { keyword, say: saying ? [saying] : [], gloss: [], mode: "say", leaf: line.leaf, volume: line.volume };
  };

  for (const line of lines) {
    // El apéndice marca con «*» los artículos ya tratados en el cuerpo.
    const text = line.text.trim().replace(/^\*\s*/, "");
    // Letra divisoria de sección o folio suelto.
    if (/^[A-ZÁÉÍÓÚÑ]{1,2}$/.test(text) || /^[IVX]{2,4}$/.test(text)) continue;
    if (current && /^[a-záéíóúñü]/.test(text)) {
      const parts = current.mode === "gloss" ? current.gloss : current.say;
      if (parts.length > 0 && parts[parts.length - 1].trimEnd().endsWith("-")) {
        parts.push(text);
        continue;
      }
    }
    // Un encabezado de palabra clave legible abre entrada y actualiza la
    // sección en cualquier banda: la rejilla a veces lo clasifica en la
    // banda 1 (o peor) y antes quedaba enterrado en la glosa anterior con
    // la sección heredada equivocada.
    const heading = text.match(HEADING_SPLIT);
    if (heading) {
      keyword = heading[1].trim().replace(/[\s.-]+$/, "");
      start(line, heading[2]);
    } else if (line.band === 0 || line.band === 1) {
      start(line, text);
    } else if (current) {
      if (line.band === 3) current.mode = "gloss";
      (current.mode === "gloss" ? current.gloss : current.say).push(text);
    }
  }
  flush();
  return entries.map((entry) => ({
    keyword: entry.keyword,
    text: joinLines(entry.say),
    meaning: joinLines(entry.gloss),
    leaf: entry.leaf,
    volume: entry.volume,
  }));
}

/** @param {string} value @returns {string} */
function cleanOcrText(value) {
  let text = value;
  for (const [pattern, replacement] of OCR_FIXES) text = text.replace(pattern, replacement);
  text = text
    .replace(/\s+([,.;:!?%»])/g, "$1")
    .replace(/([¿¡«])\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^,4\//, "Al ")
    .replace(/^,4\b/, "A")
    .replace(/^[\s"'•·|■^,;:—–-]+/, "")
    .replace(/[\s"'•·|■^>]+$/, "");
  return text;
}

/** @param {string} keyword @returns {string} */
function sectionLabel(keyword) {
  return keyword
    .toLowerCase()
    .replace(/(^|[\s-])([a-záéíóúñü])/g, (_, prefix, letter) => prefix + letter.toUpperCase());
}

/**
 * Limpia una entrada cruda y descarta remisiones vacías y fragmentos OCR
 * no fiables. Devuelve null si la entrada no debe entrar en el catálogo.
 * @param {{ keyword: string | null, text: string, meaning: string, leaf: number, volume: string }} raw
 * @param {Record<string, number>} stats
 * @returns {{ text: string, category: string, language: string, source: string, source_url: string, collection: string, section?: string, meaning?: string } | null}
 */
export function cleanEntry(raw, stats) {
  let text = cleanOcrText(raw.text);
  let meaning = cleanOcrText(raw.meaning);

  // Palabra clave pegada al refrán cuando su sangría se leyó mal.
  const embeddedHeading = text.match(/^[A-ZÁÉÍÓÚÑÜ][A-ZÁÉÍÓÚÑÜ \-]{1,34}\.?\s*[—–-]\s*(.+)$/);
  if (embeddedHeading) text = embeddedHeading[1].trim();

  // Remisión al final del refrán («— V. …»): se conserva el refrán y se
  // descarta la remisión; si la glosa es solo una remisión, queda sin glosa.
  const reference = text.match(CROSS_REFERENCE);
  if (reference) {
    text = text.slice(0, reference.index).trim();
    stats.crossReferencesStripped += 1;
  }
  if (/^(V\.|Véase)\s/.test(meaning)) {
    meaning = "";
    stats.crossReferenceGlosses += 1;
  }
  // Glosa que empieza en minúscula: fragmento de una glosa cuyo inicio se
  // perdió o quedó pegado a otra entrada; se conserva el refrán sin glosa.
  // Va antes de la separación en línea: si la glosa era un fragmento, el
  // texto fusionado aún puede separarse en refrán y glosa de verdad.
  if (/^[a-záéíóúñü]/.test(meaning)) {
    meaning = "";
    stats.fragmentGlossesDropped += 1;
  }
  // Glosa pegada al refrán cuando la sangría no la separó. Corre aunque
  // ya haya glosa: en los registros fusionados la glosa presente es de
  // las entradas siguientes y la propia va pegada al texto; la separada
  // se antepone para que la definición propia quede primera.
  const inline = text.match(INLINE_GLOSS);
  if (inline) {
    const separated = text.slice(inline.index + inline[0].length - inline[2].length).trim();
    text = text.slice(0, inline.index + 1).trim();
    meaning = meaning ? `${separated} ${meaning}` : separated;
    stats.inlineGlossesSplit += 1;
  }
  meaning = meaning
    // Título de la parte siguiente («APÉNDICE») pegado al final de la glosa.
    .replace(/\s+APÉNDICE\.?$/, "")
    .replace(/[£$#@\\|<>^~`_={}■]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*[-—–]+\.?$/, "");

  // Nota al pie que sobrevivió al filtro por coordenadas: nunca es refrán.
  if (/^\(\d+\)\s/.test(text)) {
    stats.droppedShort += 1;
    return null;
  }
  // Fragmento de glosa clasificado como refrán: empieza en minúscula y
  // no trae glosa propia.
  if (/^[a-záéíóúñü]/.test(text) && !meaning) {
    stats.droppedShort += 1;
    return null;
  }
  if (text.length < 8 || text.split(/\s+/).length < 2) {
    stats.droppedShort += 1;
    return null;
  }
  if (text.length > 280) {
    stats.droppedLong += 1;
    return null;
  }
  // Un «?» que no cierra una interrogación es casi siempre una «m/n» mal
  // leída por el OCR; con símbolos de ese tipo el texto no es fiable.
  const withoutQuestionMarks = text.replace(/^¿/, "").replace(/\?$/, "");
  if (/[£$#@\\|<>^~`_={}■*?]/.test(withoutQuestionMarks)) {
    stats.droppedUnreliable += 1;
    return null;
  }
  if (!/[.?!…]$/.test(text)) text += ".";
  if (meaning && !/[.?!…]$/.test(meaning)) meaning += ".";

  const volume = VOLUMES.find((candidate) => candidate.id === raw.volume);
  const isAppendix = volume?.appendixFromLeaf != null && raw.leaf >= volume.appendixFromLeaf;
  const entry = {
    text,
    category: "refran",
    language: "es",
    source: "sbarbi",
    source_url: `https://archive.org/details/${raw.volume}/page/n${raw.leaf - 1}/mode/1up`,
    collection: "Diccionario de refranes (Sbarbi, 1922)",
  };
  if (raw.keyword) {
    entry.section = isAppendix ? `Apéndice: ${sectionLabel(raw.keyword)}` : sectionLabel(raw.keyword);
  }
  if (meaning) entry.meaning = meaning;
  return entry;
}

/** @returns {Promise<Set<string>>} */
async function loadExistingKeys() {
  const keys = new Set();
  for (const name of EXISTING_CATALOGS) {
    const path = fileURLToPath(new URL(`../data/${name}`, import.meta.url));
    const entries = JSON.parse(await readFile(path, "utf8"));
    for (const entry of entries) keys.add(normalizeSayingText(entry.text));
  }
  return keys;
}

/**
 * Descarga el DjVu XML de ambos tomos, extrae las entradas y deduplica
 * contra el resto del catálogo y consigo mismo (normalización sin
 * acentos, la misma del importador de Wikiquote).
 * @param {typeof fetch} [fetchImpl]
 * @param {Set<string>} [existingKeys]
 * @returns {Promise<{ entries: object[], stats: Record<string, number> }>}
 */
export async function importSbarbiCatalog(fetchImpl = fetch, existingKeys = null) {
  const stats = {
    raw: 0,
    crossReferencesStripped: 0,
    crossReferenceGlosses: 0,
    inlineGlossesSplit: 0,
    fragmentGlossesDropped: 0,
    droppedShort: 0,
    droppedLong: 0,
    droppedUnreliable: 0,
    duplicatesExisting: 0,
    duplicatesInternal: 0,
    withGloss: 0,
  };
  const seen = new Set(existingKeys ?? (await loadExistingKeys()));
  const existing = new Set(seen);
  const entries = [];

  for (const volume of VOLUMES) {
    const url = `https://archive.org/download/${volume.id}/${volume.id}_djvu.xml`;
    const response = await fetchImpl(url, {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
    const xml = await response.text();
    const pageWidths = [...xml.matchAll(/<OBJECT[^>]* width="(\d+)"/g)].map((match) => Number(match[1]));
    const pages = parseDjvuXml(xml, volume);
    const lines = pages.flatMap((pageLines) =>
      classifyPageLines(pageLines, pageWidths[pageLines[0].leaf - 1] ?? 2279),
    );
    for (const raw of extractRawEntries(lines)) {
      stats.raw += 1;
      const entry = cleanEntry(raw, stats);
      if (!entry) continue;
      const key = normalizeSayingText(entry.text);
      if (existing.has(key)) {
        stats.duplicatesExisting += 1;
        continue;
      }
      if (seen.has(key)) {
        stats.duplicatesInternal += 1;
        continue;
      }
      seen.add(key);
      if (entry.meaning) stats.withGloss += 1;
      entries.push(entry);
    }
  }

  entries.sort((left, right) => left.text.localeCompare(right.text, "es"));
  return { entries, stats };
}

async function main() {
  const { entries, stats } = await importSbarbiCatalog();
  // Umbral de sanidad: el diccionario completo ronda las 22.000 entradas
  // crudas; por debajo de estos mínimos la extracción se considera rota
  // (OCR o sangrías mal leídas) y no se sobrescribe el catálogo.
  if (stats.raw < 15_000 || entries.length < 10_000) {
    throw new Error(
      `Sbarbi extraction below sanity threshold: ${stats.raw} raw, ${entries.length} net entries`,
    );
  }
  const chunkSize = Math.ceil(entries.length / OUTPUT_PARTS);
  for (let part = 1; part <= OUTPUT_PARTS; part += 1) {
    const chunk = entries.slice((part - 1) * chunkSize, part * chunkSize);
    await writeFile(outputPath(part), `${JSON.stringify(chunk, null, 2)}\n`, "utf8");
  }
  console.log(
    `Imported ${entries.length} Sbarbi entries (${stats.withGloss} with gloss) from ${stats.raw} raw; ` +
      `${stats.duplicatesExisting} duplicates against the catalog, ${stats.duplicatesInternal} internal, ` +
      `${stats.droppedShort + stats.droppedLong + stats.droppedUnreliable} unreliable dropped, ` +
      `${stats.crossReferencesStripped} cross-references stripped`,
  );
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
