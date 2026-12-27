# Atribución del catálogo de Wiktionary

`wiktionary.json` contiene los títulos de 247 páginas listadas en la categoría
[Spanish proverbs de Wiktionary](https://en.wiktionary.org/wiki/Category:Spanish_proverbs).
La instantánea se obtuvo el 27 de diciembre de 2026 mediante la API de MediaWiki.

Cada campo `text` conserva el título de la página fuente. No se copiaron sus
definiciones, ejemplos ni otros contenidos. Cada registro incluye un enlace a su
artículo original, donde se puede consultar el historial y la atribución a sus
autores. El importador está en `scripts/import-wiktionary.mjs`.

Wiktionary publica el texto de sus entradas bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
y también bajo la GNU Free Documentation License. Esta colección derivada se
ofrece bajo CC BY-SA 4.0. Esta licencia de datos es independiente de la licencia
MIT del código fuente y no se aplica a `data/seed.json` ni a otros datos de
terceros.

La importación conserva los títulos tal como los devuelve la API y añade los
metadatos de categoría, idioma y fuente que necesita la aplicación. La categoría
de origen puede cambiar; ejecuta `node scripts/import-wiktionary.mjs` para
generar una nueva instantánea y revisa los cambios antes de publicarla.