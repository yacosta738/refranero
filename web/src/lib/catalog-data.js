import cervantesvirtual from "../../../data/cervantesvirtual.json";
import sbarbi1 from "../../../data/sbarbi-1.json";
import sbarbi2 from "../../../data/sbarbi-2.json";
import sbarbi3 from "../../../data/sbarbi-3.json";
import sbarbi4 from "../../../data/sbarbi-4.json";
import sbarbi5 from "../../../data/sbarbi-5.json";
import seed from "../../../data/seed.json";
import wikcionario from "../../../data/wikcionario.json";
import wikiquote from "../../../data/wikiquote.json";
import wiktionary from "../../../data/wiktionary.json";
import { combineCatalogs } from "./catalog.js";

/** Catálogo completo servido como JSON aparte (ver pages/catalog.json.ts). */
const sbarbi = [...sbarbi1, ...sbarbi2, ...sbarbi3, ...sbarbi4, ...sbarbi5];

export const sayings = combineCatalogs(seed, wiktionary, cervantesvirtual, wikiquote, wikcionario, sbarbi);
