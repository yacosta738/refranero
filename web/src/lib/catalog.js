/** @typedef {{ text: string, category: string, language: string, source: string, source_url: string, collection?: string, section?: string, meaning?: string }} Saying */

/** @param {unknown} value @returns {value is Saying} */
function isSaying(value) {
  if (
    typeof value !== "object" ||
    value === null ||
    !("text" in value) ||
    typeof value.text !== "string" ||
    !("category" in value) ||
    typeof value.category !== "string" ||
    !("language" in value) ||
    typeof value.language !== "string" ||
    !("source" in value) ||
    typeof value.source !== "string" ||
    !("source_url" in value) ||
    typeof value.source_url !== "string" ||
    ("collection" in value && typeof value.collection !== "string") ||
    ("section" in value && typeof value.section !== "string") ||
    ("meaning" in value && typeof value.meaning !== "string")
  ) {
    return false;
  }

  try {
    return new URL(value.source_url).protocol === "https:";
  } catch {
    return false;
  }
}

/** @param {unknown} value @returns {Saying[]} */
export function parseCatalog(value) {
  return Array.isArray(value) ? value.filter(isSaying) : [];
}

/** @param {readonly Saying[]} entries @returns {Saying[]} */
export function filterSpanishRefranes(entries) {
  return entries.filter((entry) => entry.language === "es" && entry.category === "refran");
}

/** @param {...unknown} catalogs @returns {Saying[]} */
export function combineCatalogs(...catalogs) {
  return filterSpanishRefranes(catalogs.flatMap((catalog) => parseCatalog(catalog)));
}

/** @param {string} source @returns {string} */
export function sourceLabel(source) {
  switch (source) {
    case "cervantes_virtual":
      return "Cervantes Virtual";
    case "cvc":
      return "CVC / Wayback";
    case "wiktionary":
      return "Wiktionary";
    case "wikiquote":
      return "Wikiquote";
    case "wikcionario":
      return "Wikcionario";
    case "sbarbi":
      return "Sbarbi (1922)";
    default:
      return "Fuente registrada";
  }
}

/**
 * Peso del sorteo aleatorio por entrada según la fuente. El núcleo usual
 * (semilla, Wiktionary, Cervantes Virtual, Wikiquote, Wikcionario) pesa 8
 * y las colecciones históricas voluminosas (Sbarbi y las que vengan en la
 * Fase 3) pesan 1: con 7.829 entradas usuales y 20.247 de Sbarbi, el
 * aleatorio cae en el núcleo ~76 % de las veces en vez del 28 % uniforme,
 * sin esconder el resto de la colección ni de la búsqueda.
 * @param {string} source @returns {number}
 */
export function randomWeight(source) {
  return source === "sbarbi" ? 1 : 8;
}

/**
 * @param {readonly Saying[]} entries
 * @param {string | null} currentText
 * @param {() => number} [random=Math.random]
 * @returns {Saying | null}
 */
export function chooseRandom(entries, currentText, random = Math.random) {
  if (entries.length === 0) return null;

  const alternatives = entries.filter((entry) => entry.text !== currentText);
  const pool = alternatives.length > 0 ? alternatives : entries;
  const totalWeight = pool.reduce((sum, entry) => sum + randomWeight(entry.source), 0);
  let ticket = random() * totalWeight;
  for (const entry of pool) {
    ticket -= randomWeight(entry.source);
    if (ticket < 0) return entry;
  }
  return pool[pool.length - 1] ?? null;
}

/**
 * @param {readonly Saying[]} entries
 * @param {readonly Saying[]} fallbackEntries
 * @param {string | null} currentText
 * @param {() => number} [random=Math.random]
 * @returns {Saying | null}
 */
export function chooseRandomWithFallback(entries, fallbackEntries, currentText, random = Math.random) {
  return chooseRandom(entries, currentText, random) ?? chooseRandom(fallbackEntries, currentText, random);
}

/**
 * Segmentos contiguos por fuente del catálogo combinado, en orden. El
 * manifiesto de trozos los publica para poder sortear sin descargar todo
 * el catálogo: se elige segmento ponderado y luego posición dentro de él.
 * @param {readonly Saying[]} entries
 * @returns {{ source: string, start: number, count: number }[]}
 */
export function catalogSegments(entries) {
  /** @type {{ source: string, start: number, count: number }[]} */
  const segments = [];
  entries.forEach((entry, index) => {
    const last = segments[segments.length - 1];
    if (last && last.source === entry.source) {
      last.count += 1;
    } else {
      segments.push({ source: entry.source, start: index, count: 1 });
    }
  });
  return segments;
}

/**
 * Sortea una posición del catálogo ponderando por fuente, solo con los
 * segmentos del manifiesto (sin tener las entradas cargadas).
 * @param {readonly { source: string, start: number, count: number }[]} segments
 * @param {() => number} [random=Math.random]
 * @returns {number} Posición global sorteada, o -1 si no hay segmentos.
 */
export function pickWeightedIndex(segments, random = Math.random) {
  const totalWeight = segments.reduce(
    (sum, segment) => sum + segment.count * randomWeight(segment.source),
    0,
  );
  if (totalWeight === 0) return -1;

  let ticket = random() * totalWeight;
  for (const segment of segments) {
    ticket -= segment.count * randomWeight(segment.source);
    if (ticket < 0) {
      return segment.start + Math.min(segment.count - 1, Math.floor(random() * segment.count));
    }
  }
  const last = segments[segments.length - 1];
  return last.start + last.count - 1;
}

/**
 * @typedef {{ hidden: boolean | string, addEventListener: (type: "click", listener: (event: Event) => void) => void }} RandomSayingButton
 * @param {readonly RandomSayingButton[]} buttons
 * @param {readonly Saying[]} entries
 * @param {() => string | null} getCurrentText
 * @param {(saying: Saying) => void} onChange
 * @param {() => number} [random=Math.random]
 */
export function bindRandomSayingButtons(buttons, entries, getCurrentText, onChange, random = Math.random) {
  if (entries.length === 0) {
    for (const button of buttons) button.hidden = true;
    return;
  }

  const updateSaying = () => {
    const next = chooseRandom(entries, getCurrentText(), random);
    if (next !== null) onChange(next);
  };

  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener("click", updateSaying);
  }

  updateSaying();
}

/**
 * @param {RandomSayingButton} button
 * @param {readonly Saying[]} entries
 * @param {() => string | null} getCurrentText
 * @param {(saying: Saying) => void} onChange
 * @param {() => number} [random=Math.random]
 */
export function bindRandomSayingButton(button, entries, getCurrentText, onChange, random = Math.random) {
  bindRandomSayingButtons([button], entries, getCurrentText, onChange, random);
}
/** @param {string} value @returns {string} */
export function normalizeSearchText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Texto de búsqueda normalizado por entrada, cacheado: normalizar las
 * 28.076 entradas en cada tecla costaba ~150-225 ms; con la caché, filtrar
 * baja a unos pocos ms. La caché vive lo que vivan los objetos entrada.
 * @type {WeakMap<Saying, string>}
 */
const searchTextCache = new WeakMap();

/** @param {Saying} saying @returns {string} */
export function sayingSearchText(saying) {
  let cached = searchTextCache.get(saying);
  if (cached === undefined) {
    cached = normalizeSearchText(
      [saying.text, saying.collection, saying.section, saying.meaning].filter(Boolean).join(" "),
    );
    searchTextCache.set(saying, cached);
  }
  return cached;
}

/** @param {number} value @returns {string} */
export function formatCount(value) {
  return value.toLocaleString("es-ES", { useGrouping: "always" });
}

/** Refranes visibles por tanda en la colección antes de pulsar «Mostrar más». */
export const COLLECTION_PAGE_SIZE = 24;

/**
 * Filtra el catálogo por una búsqueda sin acentos: todos los términos deben
 * aparecer en el texto, la colección, la sección o la glosa del refrán.
 * @param {readonly Saying[]} entries @param {string} query @returns {Saying[]}
 */
export function filterSayings(entries, query) {
  const terms = normalizeSearchText(query).split(" ").filter(Boolean);
  if (terms.length === 0) return [...entries];
  return entries.filter((entry) => {
    const haystack = sayingSearchText(entry);
    return terms.every((term) => haystack.includes(term));
  });
}

/**
 * Como filterSayings pero devuelve posiciones globales: con el catálogo
 * troceado, la búsqueda trabaja sobre índices y solo se descargan los
 * trozos que contienen las entradas visibles.
 * @param {readonly Saying[]} entries @param {string} query @returns {number[]}
 */
export function filterSayingIndices(entries, query) {
  const terms = normalizeSearchText(query).split(" ").filter(Boolean);
  /** @type {number[]} */
  const indices = [];
  entries.forEach((entry, index) => {
    if (terms.length === 0 || terms.every((term) => sayingSearchText(entry).includes(term))) {
      indices.push(index);
    }
  });
  return indices;
}

/** Entradas por trozo del catálogo servido como JSON estático. */
export const CATALOG_CHUNK_SIZE = 1000;

/**
 * Plan de trozos del catálogo: posiciones [start, start+count) por trozo.
 * @param {number} total @param {number} [chunkSize]
 * @returns {{ index: number, start: number, count: number }[]}
 */
export function planCatalogChunks(total, chunkSize = CATALOG_CHUNK_SIZE) {
  /** @type {{ index: number, start: number, count: number }[]} */
  const chunks = [];
  for (let start = 0, index = 0; start < total; start += chunkSize, index += 1) {
    chunks.push({ index, start, count: Math.min(chunkSize, total - start) });
  }
  return chunks;
}

/** @param {number} position @param {number} [chunkSize] @returns {number} */
export function chunkIndexFor(position, chunkSize = CATALOG_CHUNK_SIZE) {
  return Math.floor(position / chunkSize);
}

/**
 * Recorta una lista ya filtrada a las tandas visibles y dice si queda más.
 * @param {readonly Saying[]} entries @param {number} shown
 * @returns {{ visible: Saying[], remaining: number, hasMore: boolean }}
 */
export function paginateSayings(entries, shown) {
  const visible = entries.slice(0, Math.max(0, shown));
  const remaining = entries.length - visible.length;
  return { visible, remaining, hasMore: remaining > 0 };
}
