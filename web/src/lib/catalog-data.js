import cervantesvirtual from "../../../data/cervantesvirtual.json";
import sbarbi from "../../../data/sbarbi.json";
import seed from "../../../data/seed.json";
import wikcionario from "../../../data/wikcionario.json";
import wikiquote from "../../../data/wikiquote.json";
import wiktionary from "../../../data/wiktionary.json";
import { combineCatalogs } from "./catalog.js";

/** Catálogo completo servido como JSON aparte (ver pages/catalog.json.ts). */
export const sayings = combineCatalogs(seed, wiktionary, cervantesvirtual, wikiquote, wikcionario, sbarbi);
