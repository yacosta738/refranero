import assert from "node:assert/strict";
import test from "node:test";
import { chooseRandom, filterSpanishRefranes, parseCatalog, sourceLabel } from "../src/lib/catalog.js";
import seed from "../../data/seed.json" with { type: "json" };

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