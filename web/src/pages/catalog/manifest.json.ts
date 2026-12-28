import { CATALOG_CHUNK_SIZE, catalogSegments, planCatalogChunks } from "../../lib/catalog.js";
import { sayings } from "../../lib/catalog-data.js";

// Manifiesto del catálogo troceado: lo único que el cliente descarga al
// entrar (unos cientos de bytes). Con él sortea el refrán aleatorio
// ponderado por fuente y sabe qué trozo pedir para cada tanda; el
// catálogo completo (10,15 MB) ya no viaja entero en la primera carga.
export function GET() {
  return new Response(
    JSON.stringify({
      total: sayings.length,
      chunkSize: CATALOG_CHUNK_SIZE,
      chunks: planCatalogChunks(sayings.length).length,
      segments: catalogSegments(sayings),
    }),
    { headers: { "content-type": "application/json; charset=utf-8" } },
  );
}
