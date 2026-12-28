import assert from "node:assert/strict";
import test from "node:test";
import { classifyPageLines, cleanEntry, extractRawEntries } from "../../scripts/import-sbarbi.mjs";

const stats = () => ({
  crossReferencesStripped: 0,
  crossReferenceGlosses: 0,
  inlineGlossesSplit: 0,
  fragmentGlossesDropped: 0,
  droppedShort: 0,
  droppedLong: 0,
  droppedUnreliable: 0,
});

/** @param {string} text @param {string} [meaning] @param {string} [keyword] */
const raw = (text, meaning = "", keyword = "Prueba") => ({
  keyword,
  text,
  meaning,
  leaf: 100,
  volume: "diccionarioderef01sbaruoft",
});

test("la apertura interrogativa mal leída se corrige a ¿ y no a ¡", () => {
  assert.equal(cleanEntry(raw("iQué tal?"), stats())?.text, "¿Qué tal?");
  assert.equal(cleanEntry(raw("f Quién me compra un lio?"), stats())?.text, "¿Quién me compra un lio?");
  // La exclamación legítima conserva su signo.
  assert.equal(cleanEntry(raw("¡Qué buen manjar!"), stats())?.text, "¡Qué buen manjar!");
});

test("una nota al pie nunca entra como refrán", () => {
  assert.equal(cleanEntry(raw("(1) Carta de Paracuellos escrita hace años."), stats()), null);
});

test("la glosa pegada tras exclamación se separa del refrán", () => {
  const entry = /** @type {{ text: string, meaning?: string }} */ (
    cleanEntry(raw("¡Alabo la llaneza! Moteja a los que presumen.", "fragmento"), stats())
  );
  assert.equal(entry.text, "¡Alabo la llaneza!");
  assert.equal(entry.meaning, "Moteja a los que presumen.");
});

test("un encabezado en banda 1 abre entrada y actualiza la sección", () => {
  const entries = extractRawEntries([
    { band: 0, text: "BÁRTULOS. — Sentada la basa.", leaf: 50, volume: "diccionarioderef01sbaruoft" },
    { band: 1, text: "BASA. — Sentada la basa, o esta basa.", leaf: 50, volume: "diccionarioderef01sbaruoft" },
  ]);
  assert.equal(entries[1].keyword, "BASA");
  assert.equal(entries[1].text, "Sentada la basa, o esta basa.");
});

test("el encabezado corriente y el folio no entran en la clasificación", () => {
  /** @param {number} x0 @param {number} y @param {string} text */
  const line = (x0, y, text) => ({ x0, x1: x0 + 300, y, text, leaf: 490, volume: "diccionarioderef02sbaruoft" });
  const page = [
    line(1165, 211, "APÉNDICE"),
    line(1111, 217, "— 454 —"),
    line(200, 300, "AGUA. — Coger las aguas."),
    line(247, 340, "Recoger el agua de lluvia."),
    line(341, 380, "Dícese del que aprovecha la ocasión."),
    line(200, 420, "Agudo como un pensamiento."),
  ];
  const classified = classifyPageLines(page, 2279);
  assert.ok(classified.every((entry) => entry.text !== "APÉNDICE" && entry.text !== "— 454 —"));
  assert.ok(classified.some((entry) => entry.text.startsWith("AGUA.")));
});
