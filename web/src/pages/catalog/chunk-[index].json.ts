import { planCatalogChunks } from "../../lib/catalog.js";
import { sayings } from "../../lib/catalog-data.js";

// Trozos estáticos del catálogo (1.000 entradas cada uno, ~40-155 KB gzip
// según la fuente): el cliente descarga solo los que necesita para el
// aleatorio y las tandas visibles, y todos en paralelo la primera vez que
// se busca. Ver catalog/manifest.json.
export function getStaticPaths() {
  return planCatalogChunks(sayings.length).map((chunk) => ({
    params: { index: String(chunk.index) },
    props: { start: chunk.start, count: chunk.count },
  }));
}

export function GET({ props }: { props: { start: number; count: number } }) {
  return new Response(JSON.stringify(sayings.slice(props.start, props.start + props.count)), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
