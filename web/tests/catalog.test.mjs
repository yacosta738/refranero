import assert from "node:assert/strict";
import test from "node:test";
import { CATALOG_CHUNK_SIZE, COLLECTION_PAGE_SIZE, catalogSegments, chooseRandom, chooseRandomWithFallback, chunkIndexFor, combineCatalogs, filterSayingIndices, filterSayings, filterSpanishRefranes, formatCount, normalizeSearchText, paginateSayings, parseCatalog, pickWeightedIndex, planCatalogChunks, randomWeight, sayingSearchText, sourceLabel } from "../src/lib/catalog.js";
import cervantesvirtual from "../../data/cervantesvirtual.json" with { type: "json" };
import sbarbi1 from "../../data/sbarbi-1.json" with { type: "json" };
import sbarbi2 from "../../data/sbarbi-2.json" with { type: "json" };
import sbarbi3 from "../../data/sbarbi-3.json" with { type: "json" };
import sbarbi4 from "../../data/sbarbi-4.json" with { type: "json" };
import sbarbi5 from "../../data/sbarbi-5.json" with { type: "json" };

const sbarbi = [...sbarbi1, ...sbarbi2, ...sbarbi3, ...sbarbi4, ...sbarbi5];
import seed from "../../data/seed.json" with { type: "json" };
import wikcionario from "../../data/wikcionario.json" with { type: "json" };
import wikiquote from "../../data/wikiquote.json" with { type: "json" };
import wiktionary from "../../data/wiktionary.json" with { type: "json" };

const spanish = {
  text: "Refrán español",
  category: "refran",
  language: "es",
  source: "cervantes_virtual",
  source_url: "https://example.test/es",
};
const paremia = {
  text: "Paremia española",
  category: "paremia",
  language: "es",
  source: "cervantes_virtual",
  source_url: "https://example.test/paremia",
};
const english = {
  text: "English proverb",
  category: "refran",
  language: "en",
  source: "cvc",
  source_url: "https://example.test/en",
};
const entries = [spanish, paremia, english];

test("el filtro conserva solo refranes españoles y sus fuentes", () => {
  assert.deepEqual(filterSpanishRefranes(entries), [spanish]);
});

test("la web incluye todas las entradas españolas de categoría refran de la semilla", () => {
  const expected = seed.filter((entry) => entry.language === "es" && entry.category === "refran");

  assert.deepEqual(filterSpanishRefranes(parseCatalog(seed)), expected);
});

test("la colección web combina la semilla, Wiktionary, Cervantes Virtual, Wikiquote, Wikcionario y Sbarbi", () => {
  const expectedSeed = seed.filter((entry) => entry.language === "es" && entry.category === "refran");
  const catalog = combineCatalogs(seed, wiktionary, cervantesvirtual, wikiquote, wikcionario, sbarbi);

  assert.equal(
    catalog.length,
    expectedSeed.length + wiktionary.length + cervantesvirtual.length + wikiquote.length + wikcionario.length + sbarbi.length,
  );
  assert.equal(catalog.length, 28146);
  assert.deepEqual(catalog.slice(-sbarbi.length), sbarbi);
});

test("los catálogos de Wikiquote y Wikcionario conservan entradas únicas y sus fuentes", () => {
  assert.equal(wikiquote.length, 6220);
  assert.equal(new Set(wikiquote.map((entry) => entry.text)).size, wikiquote.length);
  assert.ok(wikiquote.every((entry) => entry.source === "wikiquote"));
  assert.ok(wikiquote.every((entry) => entry.source_url.startsWith("https://es.wikiquote.org/wiki/")));
  assert.equal(wikcionario.length, 181);
  assert.equal(new Set(wikcionario.map((entry) => entry.text)).size, wikcionario.length);
  assert.ok(wikcionario.every((entry) => entry.source === "wikcionario"));
  assert.ok(wikcionario.every((entry) => entry.source_url.startsWith("https://es.wiktionary.org/wiki/")));
});

test("el catálogo de Sbarbi conserva sus entradas únicas, glosas y enlaces al escaneo", () => {
  assert.equal(sbarbi.length, 20317);
  assert.equal(new Set(sbarbi.map((entry) => entry.text)).size, sbarbi.length);
  assert.ok(sbarbi.every((entry) => entry.source === "sbarbi"));
  assert.ok(
    sbarbi.every((entry) =>
      /^https:\/\/archive\.org\/details\/diccionarioderef0[12]sbaruoft\/page\/n\d+\/mode\/1up$/.test(entry.source_url),
    ),
  );
  assert.equal(sbarbi.filter((entry) => entry.meaning).length, 17682);
  assert.ok(sbarbi.every((entry) => entry.collection === "Diccionario de refranes (Sbarbi, 1922)"));
});

test("el catálogo de Cervantes Virtual conserva sus entradas únicas y sus fuentes", () => {
  assert.equal(cervantesvirtual.length, 1174);
  assert.equal(new Set(cervantesvirtual.map((entry) => entry.text)).size, cervantesvirtual.length);
  assert.ok(cervantesvirtual.every((entry) => entry.source === "cervantes_virtual"));
  assert.ok(
    cervantesvirtual.every((entry) =>
      entry.source_url.startsWith("https://www.cervantesvirtual.com/obra-visor/"),
    ),
  );
});

test("la instantánea de Wiktionary conserva sus 247 títulos únicos y sus enlaces", () => {
  assert.equal(wiktionary.length, 247);
  assert.equal(new Set(wiktionary.map((entry) => entry.text)).size, wiktionary.length);
  assert.ok(wiktionary.every((entry) => entry.source === "wiktionary"));
  assert.ok(wiktionary.every((entry) => entry.source_url.startsWith("https://en.wiktionary.org/wiki/")));
});

test("el catálogo descarta entradas con fuentes que no usan HTTPS", () => {
  const invalid = { ...spanish, source_url: "javascript:alert(1)" };

  assert.deepEqual(parseCatalog([spanish, invalid]), [spanish]);
});

test("el catálogo queda vacío cuando el dato no es una lista", () => {
  assert.deepEqual(parseCatalog({}), []);
});

test("las fuentes conocidas tienen un nombre legible y la fuente desconocida conserva su categoría", () => {
  assert.equal(sourceLabel("cervantes_virtual"), "Cervantes Virtual");
  assert.equal(sourceLabel("cvc"), "CVC / Wayback");
  assert.equal(sourceLabel("wiktionary"), "Wiktionary");
  assert.equal(sourceLabel("wikiquote"), "Wikiquote");
  assert.equal(sourceLabel("wikcionario"), "Wikcionario");
  assert.equal(sourceLabel("sbarbi"), "Sbarbi (1922)");
  assert.equal(sourceLabel("other"), "Fuente registrada");
});

test("el sorteo evita repetir la entrada actual cuando existe otra", () => {
  const result = chooseRandom(entries, spanish.text, () => 0);

  assert.equal(result, paremia);
});

test("el sorteo devuelve null cuando el catálogo está vacío", () => {
  assert.equal(chooseRandom([], null, () => 0), null);
});

test("el sorteo conserva la única entrada disponible", () => {
  assert.equal(chooseRandom([spanish], spanish.text, () => 0), spanish);
});

test("el sorteo usa el catálogo local cuando falla la fuente principal", () => {
  assert.equal(chooseRandomWithFallback([], [spanish, paremia], spanish.text, () => 0), paremia);
  assert.equal(chooseRandomWithFallback([], [], null, () => 0), null);
});

test("la búsqueda normaliza acentos y mayúsculas", () => {
  assert.equal(normalizeSearchText("  Corazón   CONTENTÓ "), "corazon contento");
  assert.equal(
    sayingSearchText({ ...spanish, collection: "Meteorología", section: "Lluvia", meaning: "Aviso de tormenta" }),
    "refran espanol meteorologia lluvia aviso de tormenta",
  );
});

test("el catálogo conserva colección, sección y glosa y descarta tipos inválidos", () => {
  const rich = { ...spanish, collection: "Enseñanza", section: "Maestro", meaning: "Glosa" };
  assert.deepEqual(parseCatalog([rich]), [rich]);
  assert.deepEqual(parseCatalog([{ ...spanish, meaning: 42 }]), []);
});

test("los conteos se formatean en es-ES", () => {
  assert.equal(formatCount(1428), "1.428");
  assert.equal(formatCount(254), "254");
});

test("la búsqueda filtra sobre todo el catálogo sin acentos y por términos", () => {
  const catalog = combineCatalogs(seed, wiktionary, cervantesvirtual);
  const corazon = filterSayings(catalog, "corazon contento");
  assert.ok(corazon.length >= 1);
  assert.ok(
    corazon.every((entry) => {
      const text = sayingSearchText(entry);
      return text.includes("corazon") && text.includes("contento");
    }),
  );
  const beyondFirstBatch = catalog.slice(COLLECTION_PAGE_SIZE).find((entry) => entry.text);
  assert.ok(beyondFirstBatch);
  const beyondQuery = sayingSearchText(beyondFirstBatch).split(" ").slice(0, 3).join(" ");
  assert.ok(filterSayings(catalog, beyondQuery).includes(beyondFirstBatch));
  assert.deepEqual(filterSayings(catalog, "  "), catalog);
  assert.deepEqual(filterSayings(catalog, "zzzqqq"), []);
});

test("la colección se muestra por tandas y sabe si queda más", () => {
  const catalog = combineCatalogs(seed, wiktionary, cervantesvirtual);
  const first = paginateSayings(catalog, COLLECTION_PAGE_SIZE);
  assert.equal(first.visible.length, COLLECTION_PAGE_SIZE);
  assert.equal(first.remaining, catalog.length - COLLECTION_PAGE_SIZE);
  assert.equal(first.hasMore, true);

  const all = paginateSayings(catalog, catalog.length + COLLECTION_PAGE_SIZE);
  assert.equal(all.visible.length, catalog.length);
  assert.equal(all.remaining, 0);
  assert.equal(all.hasMore, false);
});

test("el sorteo pondera el núcleo usual sobre las colecciones históricas", () => {
  const usual = { ...spanish, text: "Usual", source: "wikiquote" };
  const historico = { ...spanish, text: "Histórico", source: "sbarbi" };
  assert.equal(randomWeight("wikiquote"), 8);
  assert.equal(randomWeight("sbarbi"), 1);
  // Con pesos 8 y 1, un boleto al 50 % cae en el usual; al 95 %, en Sbarbi.
  assert.equal(chooseRandom([usual, historico], null, () => 0.5), usual);
  assert.equal(chooseRandom([usual, historico], null, () => 0.95), historico);
});

test("los segmentos por fuente y el sorteo por manifiesto respetan la ponderación", () => {
  const catalog = [
    { ...spanish, source: "wikiquote" },
    { ...spanish, source: "wikiquote" },
    { ...spanish, source: "sbarbi" },
  ];
  const segments = catalogSegments(catalog);
  assert.deepEqual(segments, [
    { source: "wikiquote", start: 0, count: 2 },
    { source: "sbarbi", start: 2, count: 1 },
  ]);
  // Peso total 2*8+1=17: boleto bajo cae en Wikiquote, alto en Sbarbi.
  assert.ok(pickWeightedIndex(segments, () => 0) < 2);
  assert.equal(pickWeightedIndex(segments, () => 0.99), 2);
  assert.equal(pickWeightedIndex([], () => 0), -1);
});

test("el plan de trozos cubre el catálogo sin huecos", () => {
  const chunks = planCatalogChunks(28146);
  assert.equal(chunks.length, Math.ceil(28146 / CATALOG_CHUNK_SIZE));
  assert.equal(chunks.reduce((sum, chunk) => sum + chunk.count, 0), 28146);
  assert.equal(chunks[0].start, 0);
  assert.equal(chunkIndexFor(0), 0);
  assert.equal(chunkIndexFor(CATALOG_CHUNK_SIZE), 1);
  assert.equal(chunkIndexFor(28144), chunks.length - 1);
  assert.deepEqual(planCatalogChunks(0), []);
});

test("la búsqueda por índices coincide con la búsqueda por entradas", () => {
  const catalog = combineCatalogs(seed, wiktionary, cervantesvirtual, wikiquote, wikcionario, sbarbi);
  for (const query of ["corazon contento", "perro", "zzzqqq"]) {
    const byIndex = filterSayingIndices(catalog, query).map((index) => catalog[index]);
    assert.deepEqual(byIndex, filterSayings(catalog, query));
  }
});
