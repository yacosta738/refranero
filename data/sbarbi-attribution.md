# Atribución del catálogo de Sbarbi

`data/sbarbi-1.json` … `data/sbarbi-5.json` contienen 20.247 entradas (17.609 con glosa) extraídas el
28 de diciembre de 2026 del *Diccionario de refranes, adagios, proverbios,
modismos, locuciones y frases proverbiales de la lengua española* de
José María Sbarbi y Osuna (Madrid, Librería de los Sucesores de Hernando,
1922, obra póstuma ordenada por Manuel José García): tomo I (A–LL,
páginas impresas 1–543), tomo II (M–Z) y su apéndice A–Z (páginas
impresas 481–517). Incluye refranes, adagios, proverbios, modismos y
locuciones, no solo refranes.

## Fuente y derechos

Sbarbi falleció en 1910, así que su obra está en dominio público en
España desde 1991 (regla transitoria de vida + 80 años para autores
fallecidos antes del 7 de diciembre de 1987). Se copiaron solo las
entradas y glosas de Sbarbi, no el prólogo ni el material editorial de la
edición de 1922.

La extracción parte de los escaneos de Internet Archive de los
ejemplares de la University of Toronto y de su OCR ABBYY en formato
DjVu XML, que conserva las coordenadas de cada línea:

- Tomo I: <https://archive.org/details/diccionarioderef01sbaruoft>
  (`diccionarioderef01sbaruoft_djvu.xml`, SHA-256
  `20a3ce9b48faf7780fb9efa2d0951dd9052282b9be7aab19cab93fc0d47527c6`).
- Tomo II: <https://archive.org/details/diccionarioderef02sbaruoft>
  (`diccionarioderef02sbaruoft_djvu.xml`, SHA-256
  `ecd2b27c8a70a888e23900ac965417aea3406eaa4268bceae08a4405edfc1b71`).

Cada registro enlaza a la página escaneada de su entrada
(`source_url`), conserva la palabra clave como `section` (con el
prefijo «Apéndice:» en las entradas del apéndice) y la glosa como
`meaning` cuando la hay.

No se usó la transcripción de gr-gnome.eu (Γνώμη): su licencia aparente
CC BY-NC y su base de datos estructurada no son compatibles con la
reutilización en bloque, así que la extracción se hizo desde el
escaneo en dominio público.

## Método y conteos

El importador reproducible está en `scripts/import-sbarbi.mjs`. La
tipografía del diccionario distingue por sangría la palabra clave, el
inicio de cada entrada, su continuación y el inicio de la glosa; el
parser clasifica las líneas del OCR por esa sangría, columna a columna,
une las palabras partidas con guion, descarta las remisiones
(«— V. …», 2.725 retiradas del texto) y aplica correcciones OCR
conservadoras y documentadas en el propio script.

- Entradas crudas segmentadas: 21.952.
- Descartadas por no fiables (símbolos OCR, fragmentos o longitud
  anómala): 737.
- Duplicadas contra el resto del catálogo (7.829 entradas) con
  normalización sin acentos: 815; duplicadas internas: 153.
- Netas en `data/sbarbi-*.json`: 20.247, de ellas 17.609 con glosa.

La calidad es la del OCR de Internet Archive (confianza global
declarada del 76 % en el tomo I y del 73 % en el II): en un muestreo
aleatorio de 50 entradas contrastado con el escaneo, unas 9 conservaban
algún error OCR menor (una palabra mal leída, un acento o una sección
equivocada). Ejecuta `node scripts/import-sbarbi.mjs` para generar una
nueva instantánea y revisa los cambios antes de publicarla.
