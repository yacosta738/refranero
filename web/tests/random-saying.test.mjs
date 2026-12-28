import assert from "node:assert/strict";
import test from "node:test";
import { bindRandomSayingButton, bindRandomSayingButtons } from "../src/lib/catalog.js";

const firstSaying = {
  text: "A buen entendedor, pocas palabras bastan",
  category: "refran",
  language: "es",
  source: "wiktionary",
  source_url: "https://en.wiktionary.org/wiki/A_buen_entendedor,_pocas_palabras_bastan",
};
const secondSaying = {
  text: "Más vale pájaro en mano que ciento volando",
  category: "refran",
  language: "es",
  source: "cervantes_virtual",
  source_url: "https://example.test/mas-vale-pajaro",
};

test("el botón muestra otro refrán y entrega también su procedencia", () => {
  const clickHandlers = /** @type {((event: Event) => void)[]} */ ([]);
  const button = {
    hidden: true,
    /** @param {string} type @param {(event: Event) => void} handler */
    addEventListener(type, handler) {
      assert.equal(type, "click");
      clickHandlers.push(handler);
    },
  };
  let currentText = firstSaying.text;
  const displayedSayings = /** @type {typeof firstSaying[]} */ ([]);

  bindRandomSayingButton(
    button,
    [firstSaying, secondSaying],
    () => currentText,
    (saying) => {
      displayedSayings.push(saying);
      currentText = saying.text;
    },
    () => 0,
  );

  assert.equal(button.hidden, false);
  assert.deepEqual(displayedSayings, [secondSaying]);
  assert.equal(currentText, secondSaying.text);

  clickHandlers[0]?.(new Event("click"));

  assert.deepEqual(displayedSayings, [secondSaying, firstSaying]);
  assert.equal(currentText, firstSaying.text);
  assert.equal(displayedSayings[1]?.source_url, firstSaying.source_url);
});

test("el botón permanece oculto cuando el catálogo está vacío", () => {
  const button = {
    hidden: false,
    addEventListener() {
      assert.fail("no debe registrar un clic sin refranes");
    },
  };

  bindRandomSayingButton(button, [], () => null, () => undefined);

  assert.equal(button.hidden, true);
});

test("varios botones comparten un sorteo inicial y cambian de refrán al activarse", () => {
  const clickHandlers = /** @type {Array<Array<(event: Event) => void>>} */ ([[], []]);
  const buttons = clickHandlers.map((handlers) => ({
    hidden: true,
    /** @param {"click"} type @param {(event: Event) => void} handler */
    addEventListener(type, handler) {
      assert.equal(type, "click");
      handlers.push(handler);
    },
  }));
  let currentText = firstSaying.text;
  const displayedSayings = /** @type {typeof firstSaying[]} */ ([]);

  bindRandomSayingButtons(
    buttons,
    [firstSaying, secondSaying],
    () => currentText,
    (saying) => {
      displayedSayings.push(saying);
      currentText = saying.text;
    },
    () => 0,
  );

  assert.deepEqual(buttons.map(({ hidden }) => hidden), [false, false]);
  assert.deepEqual(displayedSayings, [secondSaying]);
  clickHandlers[1][0]?.(new Event("click"));

  assert.deepEqual(displayedSayings, [secondSaying, firstSaying]);
  assert.equal(currentText, firstSaying.text);
});