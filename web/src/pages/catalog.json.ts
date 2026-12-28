import { sayings } from "../lib/catalog-data.js";

// El catálogo completo viaja como JSON estático aparte, cacheable y con
// carga diferida: embeberlo en el HTML dejó de ser viable al superar los
// 5.000 refranes.
export function GET() {
  return new Response(JSON.stringify(sayings), {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
