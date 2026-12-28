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
  // Y la apertura mal leída de una exclamación no se vuelve interrogación:
  // manda el signo de cierre.
  assert.equal(cleanEntry(raw("iQué buen manjar!"), stats())?.text, "¡Qué buen manjar!");
  assert.equal(cleanEntry(raw("jQué buen manjar!"), stats())?.text, "¡Qué buen manjar!");
  // Los puntos suspensivos internos no rompen la interrogación.
  assert.equal(
    cleanEntry(raw("c- Qué..., ni qué rábano frito?"), stats())?.text,
    "¿Qué..., ni qué rábano frito?",
  );
});

test("la glosa pegada tras punto se separa aunque no empiece con verbo de glosa", () => {
  const entry = /** @type {{ text: string, meaning?: string }} */ (
    cleanEntry(
      raw("Acabóse la obra. Da a entender la terminación de una cosa.", "El que tu obra corrige."),
      stats(),
    )
  );
  assert.equal(entry.text, "Acabóse la obra.");
  assert.equal(
    entry.meaning,
    "Da a entender la terminación de una cosa. El que tu obra corrige.",
  );
  const chancho = /** @type {{ text: string, meaning?: string }} */ (
    cleanEntry(
      raw("Chancho limpio nunca engorda. El que procede recta y honradamente.", "Quedar uno como un chancho."),
      stats(),
    )
  );
  assert.equal(chancho.text, "Chancho limpio nunca engorda.");
  assert.equal(
    chancho.meaning,
    "El que procede recta y honradamente. Quedar uno como un chancho.",
  );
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

test("una columna escasa con nota al pie conserva sus líneas de cuerpo", () => {
  /** @param {number} x0 @param {number} y @param {string} text */
  const line = (x0, y, text) => ({ x0, x1: x0 + 300, y, text, leaf: 490, volume: "diccionarioderef02sbaruoft" });
  // Dos líneas de cuerpo y el marcador de nota: pasa el mínimo de tres
  // antes del filtro y no debe perder el cuerpo al quitar la nota.
  const page = [
    line(200, 300, "AGUA. — Coger las aguas."),
    line(341, 340, "Dícese del que aprovecha la ocasión."),
    line(200, 2900, "(1) Nota al pie de la página."),
  ];
  const classified = classifyPageLines(page, 2279);
  assert.equal(classified.length, 2);
  assert.ok(classified.every((entry) => !entry.text.startsWith("(1)")));
  assert.ok(classified.some((entry) => entry.text.startsWith("AGUA.")));
});
