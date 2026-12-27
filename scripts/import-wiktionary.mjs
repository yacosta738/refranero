import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const API_URL = "https://en.wiktionary.org/w/api.php";
const SOURCE_ORIGIN = "https://en.wiktionary.org";
const OUTPUT_PATH = fileURLToPath(new URL("../data/wiktionary.json", import.meta.url));
const USER_AGENT = "Refranero catalog import (https://github.com/yacosta738/refranero)";

/** @param {unknown[]} pages @returns {{ text: string, category: string, language: string, source: string, source_url: string }[]} */
export function mapWiktionaryPages(pages) {
  const entries = new Map();

  for (const page of pages) {
    if (
      typeof page !== "object" ||
      page === null ||
      !("title" in page) ||
      typeof page.title !== "string" ||
      page.title.trim().length === 0 ||
      !("fullurl" in page) ||
      typeof page.fullurl !== "string"
    ) {
      continue;
    }

    let sourceUrl;

    try {
      sourceUrl = new URL(page.fullurl);
    } catch {
      continue;
    }

    if (sourceUrl.origin !== SOURCE_ORIGIN || !sourceUrl.pathname.startsWith("/wiki/")) continue;
    if (entries.has(page.title)) continue;

    entries.set(page.title, {
      text: page.title,
      category: "refran",
      language: "es",
      source: "wiktionary",
      source_url: sourceUrl.href,
    });
  }

  return Array.from(entries.values()).sort((left, right) => left.text.localeCompare(right.text, "es"));
}

/** @param {typeof fetch} [fetchImpl] */
export async function fetchWiktionaryPages(fetchImpl = fetch) {
  const params = new URLSearchParams({
    action: "query",
    generator: "categorymembers",
    gcmtitle: "Category:Spanish_proverbs",
    gcmtype: "page",
    gcmlimit: "max",
    prop: "info",
    inprop: "url",
    format: "json",
    formatversion: "2",
  });
  const pages = [];

  while (true) {
    const url = new URL(API_URL);
    url.search = params.toString();
    const response = await fetchImpl(url, {
      headers: { "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) throw new Error(`Wiktionary API returned HTTP ${response.status}`);

    const data = await response.json();
    if (data.error) throw new Error(`Wiktionary API error: ${data.error.info ?? data.error.code}`);
    if (!Array.isArray(data.query?.pages)) throw new Error("Wiktionary API response has no page list");

    pages.push(...data.query.pages);

    if (!data.continue) break;
    for (const [key, value] of Object.entries(data.continue)) params.set(key, value);
  }

  return mapWiktionaryPages(pages);
}

async function main() {
  const entries = await fetchWiktionaryPages();
  if (entries.length < 200) {
    throw new Error(`Expected at least 200 Spanish proverbs; received ${entries.length}`);
  }

  await writeFile(OUTPUT_PATH, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
  console.log(`Imported ${entries.length} Wiktionary proverbs into ${OUTPUT_PATH}`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}