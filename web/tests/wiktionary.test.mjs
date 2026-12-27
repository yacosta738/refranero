import assert from "node:assert/strict";
import test from "node:test";
import { fetchWiktionaryPages, mapWiktionaryPages } from "../../scripts/import-wiktionary.mjs";

test("convierte títulos de la categoría en refranes enlazados a Wiktionary", () => {
  assert.deepEqual(
    mapWiktionaryPages([
      {
        title: "A buen entendedor, pocas palabras bastan",
        fullurl: "https://en.wiktionary.org/wiki/A_buen_entendedor,_pocas_palabras_bastan",
      },
    ]),
    [
      {
        text: "A buen entendedor, pocas palabras bastan",
        category: "refran",
        language: "es",
        source: "wiktionary",
        source_url: "https://en.wiktionary.org/wiki/A_buen_entendedor,_pocas_palabras_bastan",
      },
    ],
  );
});

test("descarta páginas vacías, duplicadas o ajenas al dominio oficial", () => {
  const page = {
    title: "Más vale pájaro en mano",
    fullurl: "https://en.wiktionary.org/wiki/M%C3%A1s_vale_p%C3%A1jaro_en_mano",
  };

  assert.deepEqual(
    mapWiktionaryPages([
      page,
      page,
      { title: "   ", fullurl: "https://en.wiktionary.org/wiki/Empty" },
      { title: "Fuera de fuente", fullurl: "https://example.org/wiki/No" },
      { title: "URL inválida", fullurl: "javascript:alert(1)" },
    ]),
    [
      {
        text: page.title,
        category: "refran",
        language: "es",
        source: "wiktionary",
        source_url: page.fullurl,
      },
    ],
  );
});

test("sigue la continuación de la API hasta recibir todos los títulos", async () => {
  /** @type {URL[]} */
  const requests = [];
  const pages = [
    { title: "A buen entendedor", fullurl: "https://en.wiktionary.org/wiki/A_buen_entendedor" },
    { title: "Agua pasada", fullurl: "https://en.wiktionary.org/wiki/Agua_pasada" },
  ];
  /** @type {typeof fetch} */
  const fetchImpl = async (input) => {
    const url = new URL(input instanceof URL ? input.href : input.toString());
    requests.push(url);
    const body = requests.length === 1
      ? { continue: { continue: "-||", gcmcontinue: "page|1" }, query: { pages: [pages[0]] } }
      : { query: { pages: [pages[1]] } };

    return new Response(JSON.stringify(body), { status: 200 });
  };

  assert.deepEqual(await fetchWiktionaryPages(fetchImpl), [
    {
      text: "A buen entendedor",
      category: "refran",
      language: "es",
      source: "wiktionary",
      source_url: "https://en.wiktionary.org/wiki/A_buen_entendedor",
    },
    {
      text: "Agua pasada",
      category: "refran",
      language: "es",
      source: "wiktionary",
      source_url: "https://en.wiktionary.org/wiki/Agua_pasada",
    },
  ]);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].searchParams.get("gcmcontinue"), "page|1");
  assert.equal(requests[1].searchParams.get("continue"), "-||");
});