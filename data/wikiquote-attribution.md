# Atribución de los catálogos de Wikiquote y Wikcionario

`wikiquote.json` contiene 6.220 refranes extraídos el 28 de diciembre de
2026 de las páginas de la
[categoría Refranes en español de Wikiquote](https://es.wikiquote.org/wiki/Categor%C3%ADa:Refranes_en_espa%C3%B1ol)
(páginas alfabéticas A–Z y por país hispanohablante) y de las páginas
temáticas «… (refranes)», mediante la API de MediaWiki. `wikcionario.json`
contiene 181 refranes de los títulos de la
[categoría ES:Refranes del Wikcionario](https://es.wiktionary.org/wiki/Categor%C3%ADa:ES:Refranes)
que no estaban ya en el catálogo.

Ambas colecciones se deduplicaron contra `seed.json`, `wiktionary.json` y
`cervantesvirtual.json` y entre sí (557 duplicados descartados). Cada
registro conserva el texto del refrán, su colección/sección y un enlace a la
página original, donde se puede consultar el historial y la atribución a sus
autores. El importador está en `scripts/import-wikiquote.mjs`; ejecútalo para
generar una nueva instantánea y revisa los cambios antes de publicarla.

Wikiquote y Wikcionario publican su texto bajo
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) y también
bajo la GNU Free Documentation License. Estas colecciones derivadas se
ofrecen bajo CC BY-SA 4.0. Esta licencia de datos es independiente de la
licencia MIT del código fuente y no se aplica a `data/seed.json` ni a otros
datos de terceros.
