import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const USER_AGENT = "Refranero catalog import (https://github.com/yacosta738/refranero)";
const WIKIQUOTE_API = "https://es.wikiquote.org/w/api.php";
const WIKCIONARIO_API = "https://es.wiktionary.org/w/api.php";
const WIKIQUOTE_OUTPUT = fileURLToPath(new URL("../data/wikiquote.json", import.meta.url));
const WIKCIONARIO_OUTPUT = fileURLToPath(new URL("../data/wikcionario.json", import.meta.url));
const EXISTING_CATALOGS = [
  "seed.json",
  "wiktionary.json",
  "cervantesvirtual.json",
  "sbarbi-1.json",
  "sbarbi-2.json",
  "sbarbi-3.json",
  "sbarbi-4.json",
  "sbarbi-5.json",
];

// Páginas de la categoría que no son colecciones de refranes en español.
const EXCLUDED_PAGES = new Set(["Refrán", "Refranes en español", "Sancho Panza"]);

/** @param {string} value @returns {string} */
export function normalizeSayingText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** @param {string} wikitext @returns {string} */
function cleanWikitext(wikitext) {
  return wikitext
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extrae los refranes entre «» de las viñetas de una página de Wikiquote.
 * Incluye las variantes («** Variante: «…»») como entradas propias.
 * @param {string} wikitext @returns {string[]}
 */
export function extractSayings(wikitext) {
  const sayings = [];

  for (const line of wikitext.split("\n")) {
    if (!/^\*+\s/.test(line)) continue;
    const cleaned = cleanWikitext(line.replace(/^\*+\s*/, ""));
    for (const match of cleaned.matchAll(/«([^»]+)»/g)) {
      const text = match[1].replace(/\s+/g, " ").trim();
      if (text.length < 10 || !text.includes(" ") || text.includes("[...]")) continue;
      sayings.push(text.endsWith(".") ? text : `${text}.`);
    }
  }

  return sayings;
}

/**
 * @param {string} apiUrl
 * @param {Record<string, string>} params
 * @param {typeof fetch} fetchImpl
 * @returns {Promise<Record<string, unknown>>}
 */
async function apiGet(apiUrl, params, fetchImpl) {
  const url = new URL(apiUrl);
  url.search = new URLSearchParams({ ...params, format: "json", formatversion: "2" }).toString();
  const response = await fetchImpl(url, {
    headers: { "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`${apiUrl} returned HTTP ${response.status}`);
  const data = await response.json();
  if (data.error) throw new Error(`${apiUrl} error: ${data.error.info ?? data.error.code}`);
  return data;
}

/**
 * @param {string} apiUrl @param {string} category @param {typeof fetch} fetchImpl
 * @returns {Promise<{ title: string, fullurl: string }[]>}
 */
async function fetchCategoryPages(apiUrl, category, fetchImpl) {
  const pages = [];
  const params = {
    action: "query",
    generator: "categorymembers",
    gcmtitle: category,
    gcmtype: "page",
    gcmlimit: "max",
    prop: "info",
    inprop: "url",
  };

  while (true) {
    const data = await apiGet(apiUrl, params, fetchImpl);
    pages.push(...(data.query?.pages ?? []));
    if (!data.continue) break;
    Object.assign(params, data.continue);
  }

  return pages;
}

/** @param {typeof fetch} fetchImpl @returns {Promise<string[]>} */
async function fetchThematicTitles(fetchImpl) {
  const titles = [];
  const params = {
    action: "query",
    list: "search",
    srsearch: "intitle:refranes",
    srnamespace: "0",
    srlimit: "max",
  };

  while (true) {
    const data = await apiGet(WIKIQUOTE_API, params, fetchImpl);
    titles.push(...(data.query?.search ?? []).map((result) => result.title));
    if (!data.continue) break;
    Object.assign(params, data.continue);
  }

  return titles.filter((title) => title.endsWith("(refranes)"));
}

/**
 * @param {string[]} titles @param {typeof fetch} fetchImpl
 * @returns {Promise<Map<string, { wikitext: string, fullurl: string }>>}
 */
async function fetchWikitexts(titles, fetchImpl) {
  const pages = new Map();

  for (let index = 0; index < titles.length; index += 20) {
    const data = await apiGet(
      WIKIQUOTE_API,
      {
        action: "query",
        prop: "revisions|info",
        inprop: "url",
        rvprop: "content",
        rvslots: "main",
        titles: titles.slice(index, index + 20).join("|"),
      },
      fetchImpl,
    );
    for (const page of data.query?.pages ?? []) {
      const wikitext = page.revisions?.[0]?.slots?.main?.content;
      if (typeof wikitext === "string" && typeof page.fullurl === "string") {
        pages.set(page.title, { wikitext, fullurl: page.fullurl });
      }
    }
  }

  return pages;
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
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ wikiquote: object[], wikcionario: object[], stats: Record<string, number> }>}
 */
export async function importWikiquoteCatalogs(fetchImpl = fetch) {
  const seen = await loadExistingKeys();
  const stats = { wikiquotePages: 0, wikiquoteRaw: 0, wikcionarioRaw: 0, duplicates: 0 };

  const categoryPages = await fetchCategoryPages(
    WIKIQUOTE_API,
    "Categoría:Refranes en español",
    fetchImpl,
  );
  const thematicTitles = await fetchThematicTitles(fetchImpl);
  const titles = [
    ...categoryPages.map((page) => page.title).filter((title) => !EXCLUDED_PAGES.has(title)),
    ...thematicTitles,
  ].filter((title, index, all) => all.indexOf(title) === index);
  // Primero las páginas alfabéticas, después países y temas: la primera
  // aparición de cada refrán conserva su sección más canónica.
  titles.sort((left, right) => {
    const rank = (title) =>
      title.startsWith("Refranes en español (") || title.includes("preposición")
        ? 0
        : title.endsWith("(refranes)")
          ? 2
          : 1;
    return rank(left) - rank(right) || left.localeCompare(right, "es");
  });

  const wikitexts = await fetchWikitexts(titles, fetchImpl);
  stats.wikiquotePages = wikitexts.size;

  const wikiquote = [];
  for (const title of titles) {
    const page = wikitexts.get(title);
    if (!page) continue;
    for (const text of extractSayings(page.wikitext)) {
      stats.wikiquoteRaw += 1;
      const key = normalizeSayingText(text);
      if (seen.has(key)) {
        stats.duplicates += 1;
        continue;
      }
      seen.add(key);
      wikiquote.push({
        text,
        category: "refran",
        language: "es",
        source: "wikiquote",
        source_url: page.fullurl,
        collection: "Refranes en español (Wikiquote)",
        section: title,
      });
    }
  }

  const wikcionarioPages = await fetchCategoryPages(
    WIKCIONARIO_API,
    "Categoría:ES:Refranes",
    fetchImpl,
  );
  const wikcionario = [];
  for (const page of wikcionarioPages) {
    if (page.title.startsWith("Apéndice:")) continue;
    stats.wikcionarioRaw += 1;
    const text = page.title.endsWith(".") ? page.title : `${page.title}.`;
    const key = normalizeSayingText(text);
    if (seen.has(key)) {
      stats.duplicates += 1;
      continue;
    }
    seen.add(key);
    wikcionario.push({
      text,
      category: "refran",
      language: "es",
      source: "wikcionario",
      source_url: page.fullurl,
      collection: "Refranes en español (Wikcionario)",
    });
  }

  const byText = (left, right) => left.text.localeCompare(right.text, "es");
  wikiquote.sort(byText);
  wikcionario.sort(byText);
  return { wikiquote, wikcionario, stats };
}

async function main() {
  const { wikiquote, wikcionario, stats } = await importWikiquoteCatalogs();
  if (wikiquote.length < 1000) {
    throw new Error(`Expected at least 1000 Wikiquote proverbs; received ${wikiquote.length}`);
  }
  await writeFile(WIKIQUOTE_OUTPUT, `${JSON.stringify(wikiquote, null, 2)}\n`, "utf8");
  await writeFile(WIKCIONARIO_OUTPUT, `${JSON.stringify(wikcionario, null, 2)}\n`, "utf8");
  console.log(
    `Imported ${wikiquote.length} Wikiquote proverbs from ${stats.wikiquotePages} pages ` +
      `(${stats.wikiquoteRaw} raw) and ${wikcionario.length} Wikcionario proverbs ` +
      `(${stats.wikcionarioRaw} raw); ${stats.duplicates} duplicates skipped`,
  );
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
