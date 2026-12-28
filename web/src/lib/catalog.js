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
 * @param {readonly Saying[]} entries
 * @param {string | null} currentText
 * @param {() => number} [random=Math.random]
 * @returns {Saying | null}
 */
export function chooseRandom(entries, currentText, random = Math.random) {
  if (entries.length === 0) return null;

  const alternatives = entries.filter((entry) => entry.text !== currentText);
  const pool = alternatives.length > 0 ? alternatives : entries;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index] ?? null;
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

/** @param {Saying} saying @returns {string} */
export function sayingSearchText(saying) {
  return normalizeSearchText(
    [saying.text, saying.collection, saying.section, saying.meaning].filter(Boolean).join(" "),
  );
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
 * Recorta una lista ya filtrada a las tandas visibles y dice si queda más.
 * @param {readonly Saying[]} entries @param {number} shown
 * @returns {{ visible: Saying[], remaining: number, hasMore: boolean }}
 */
export function paginateSayings(entries, shown) {
  const visible = entries.slice(0, Math.max(0, shown));
  const remaining = entries.length - visible.length;
  return { visible, remaining, hasMore: remaining > 0 };
}
