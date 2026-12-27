/** @typedef {{ text: string, category: string, language: string, source: string, source_url: string }} Saying */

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
    typeof value.source_url !== "string"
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
 * @param {{ hidden: boolean | string, addEventListener: (type: "click", listener: (event: Event) => void) => void }} button
 * @param {readonly Saying[]} entries
 * @param {() => string | null} getCurrentText
 * @param {(saying: Saying) => void} onChange
 * @param {() => number} [random=Math.random]
 */
export function bindRandomSayingButton(button, entries, getCurrentText, onChange, random = Math.random) {
  if (entries.length === 0) {
    button.hidden = true;
    return;
  }

  button.hidden = false;
  button.addEventListener("click", () => {
    const next = chooseRandom(entries, getCurrentText(), random);
    if (next !== null) onChange(next);
  });
}