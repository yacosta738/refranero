# Refranero (Rust CLI)

[![crates.io](https://img.shields.io/crates/v/refranero-cli?style=flat-square&label=crates.io)](https://crates.io/crates/refranero-cli)
[![npm](https://img.shields.io/npm/v/@yacosta738/refranero?style=flat-square&label=npm)](https://www.npmjs.com/package/@yacosta738/refranero)
[![Docker Hub](https://img.shields.io/docker/v/yacosta738/refranero?sort=semver&style=flat-square&label=docker)](https://hub.docker.com/r/yacosta738/refranero/tags)
[![release](https://img.shields.io/github/v/release/yacosta738/refranero?style=flat-square&label=release)](https://github.com/yacosta738/refranero/releases/latest)
[![ci](https://img.shields.io/github/actions/workflow/status/yacosta738/refranero/ci.yml?branch=main&style=flat-square&label=ci)](https://github.com/yacosta738/refranero/actions/workflows/ci.yml)
[![license](https://img.shields.io/github/license/yacosta738/refranero?style=flat-square&label=license)](./LICENSE)

[![Rust](https://img.shields.io/badge/rust-1.89%2B-000?logo=rust&style=for-the-badge)](https://www.rust-lang.org)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-000?logo=node.js&style=for-the-badge)](https://nodejs.org)
[![SQLite](https://img.shields.io/badge/sqlite-bundled-000?logo=sqlite&style=for-the-badge)](https://www.sqlite.org)
[![Docker](https://img.shields.io/badge/docker-000?logo=docker&style=for-the-badge)](./Dockerfile)
[![GitHub Actions](https://img.shields.io/badge/release-GitHub%20Actions-000?logo=githubactions&style=for-the-badge)](./.github/workflows/release.yml)

![Refranero CLI banner with its offline-first description, supported technologies, terminal prompt, and illustrated books](assets/refranero.png)

Refranero is an offline-first command-line reader for Spanish proverbs (*refranes*) and related
sayings. It reads from a local SQLite catalog. You
can import more entries from the **Biblioteca Virtual Miguel de Cervantes**
and the historical **Centro Virtual Cervantes** index through the **Wayback Machine**.

## Quick start: get a random refrán

The main use case needs no subcommand and no options. After installing the CLI,
run:

```sh
refranero
```

In a terminal this opens the interactive reader with one random Spanish refrán
from the local catalog. The screen shows the saying, a readable source, its local
entry ID and a source hyperlink. On first use, Refranero creates the SQLite
catalog and seeds it with 16 starter entries.

Add `--plain` to print once and exit. Redirecting the output does the same, so
scripts keep working.

To run it once without a global install, use either npm or pnpm:

```sh
npx --yes @yacosta738/refranero@latest
# Or:
pnpm dlx @yacosta738/refranero@latest
```

Both commands open the same interactive reader, or print once when the output is
redirected. Node.js 18 or newer is required for the npm and pnpm packages.

## Installation options

Choose one installation method. The npm and pnpm packages include a native
executable for supported macOS, Windows, and Linux (glibc) platforms.

### Install globally with npm

```sh
npm install --global @yacosta738/refranero
refranero
```

### Install with Homebrew

The Homebrew tap provides prebuilt binaries for macOS Apple Silicon and Intel. The
same tap can be read by Homebrew-compatible clients such as nanobrew and malt.

```sh
brew tap yacosta738/refranero-homebrew-tap https://github.com/yacosta738/refranero-homebrew-tap
brew install refranero
```

With nanobrew or malt, install directly from the tap:

```sh
nb install yacosta738/refranero-homebrew-tap/refranero
mt install yacosta738/refranero-homebrew-tap/refranero
```

The tap will become installable after the next release publishes its binary
archives and checksums. Linux archives are built, but Linux formula support is
not exposed yet because compatibility with all supported formula parsers is not
verified.

### Install from crates.io

Rust 1.89 or newer is required to install or build from source.

```sh
cargo install refranero-cli
refranero
```

### Build and run from source

From the repository root, use Cargo to run the CLI without installing it:

```sh
cargo run --
cargo run -- --count 3
cargo run -- --json
cargo run -- --lang en
cargo run -- open
cargo run -- stats
```

## Aplicación web

La web estática se ejecuta con Astro y combina los refranes españoles de categoría `refran` de `data/seed.json`, la instantánea de Wiktionary en `data/wiktionary.json`, las colecciones de la Biblioteca Virtual Miguel de Cervantes en `data/cervantesvirtual.json` (1.174 refranes de cinco colecciones, recopilados el 27 de diciembre de 2026; atribución en [`data/cervantesvirtual-attribution.md`](data/cervantesvirtual-attribution.md)) y los catálogos de Wikiquote y Wikcionario en `data/wikiquote.json` y `data/wikcionario.json` (6.220 + 181 refranes netos nuevos, importados el 28 de diciembre de 2026 con deduplicación contra el resto del catálogo; atribución en [`data/wikiquote-attribution.md`](data/wikiquote-attribution.md)) y el *Diccionario de refranes* de Sbarbi (1922, dominio público) en `data/sbarbi-1.json` … `data/sbarbi-5.json` (20.317 entradas netas nuevas, 17.682 con glosa, extraídas el 28 de diciembre de 2026 del OCR de los escaneos de Internet Archive con deduplicación contra el resto del catálogo; atribución en [`data/sbarbi-attribution.md`](data/sbarbi-attribution.md)). El catálogo completo (28.146 refranes) se sirve troceado como JSON estático (`catalog/manifest.json` más trozos de 1.000 entradas en `catalog/chunk-N.json`): al entrar solo se descarga el manifiesto, el aleatorio y cada tanda piden su trozo, y la búsqueda descarga todos los trozos en paralelo la primera vez y filtra con el texto normalizado cacheado. El sorteo aleatorio pondera el núcleo usual sobre las colecciones históricas. No lee la base de datos SQLite de cada instalación del CLI; los cambios a los datos aparecen después de reconstruir el sitio. `data/wiktionary.json` contiene 247 títulos de la categoría de refranes españoles de Wiktionary, obtenidos mediante la API de MediaWiki el 27 de diciembre de 2026. Para actualizar la instantánea, ejecuta `node scripts/import-wiktionary.mjs` desde la raíz; la de Wikiquote/Wikcionario se regenera con `node scripts/import-wikiquote.mjs` y la de Sbarbi con `node scripts/import-sbarbi.mjs`; el sitio no consulta la red durante el build. La atribución y la licencia de esos datos están documentadas en [`data/wiktionary-attribution.md`](data/wiktionary-attribution.md). Desde la raíz del repo, instala las dependencias con `pnpm install`.

```sh
just web-dev
just web-check
just web-test
just web-build
```

Las comprobaciones de la web también forman parte de `just ci`. El workflow `.github/workflows/deploy-pages.yml` compila y publica la web en cada push a `main`. Para activar la publicación, abre `Settings > Pages > Build and deployment > Source` y selecciona `GitHub Actions`. El workflow usa la URL y el prefijo que reporta Pages; para compilar manualmente, configura `PUBLIC_SITE_URL` y `ASTRO_BASE` según el dominio y la ruta de publicación.

### Run the Docker image

```sh
docker run --rm yacosta738/refranero:latest --offline
```

The container displays CLI help when no arguments are provided. Pass
`--offline` to run the default random-refrán command without scheduling a
catalog refresh.

## Interactive reader

When `stdin` and `stdout` are terminals, `refranero` opens a full-screen reader.
The automatic refresh check runs before the reader opens, and its worker keeps
updating the catalog in the background while you read. On the first interactive
refresh, the worker imports all five Cervantes Virtual category pages and
processes the full A–Z Wayback index. This initial import can take longer than
later updates. The reader announces
`Catalog updated` when the new data lands; the entry on screen is not
replaced under you. Use `--offline` to skip the refresh entirely. The request
path is drawn in the
[reading-flow diagram](docs/diagrams/sequence-reading-flow.html).

While the worker runs, the reader draws a status bar above the key map with the
phase, a block bar, the percentage and the completed units:

```text
  Wayback bootstrap 1/26 (A) root ██░░░░░░░░░░  20%  8/40
```

For Wayback, the percentage and counter show completed root fichas for the
current letter, not completed letters. The phase shows the letter and its
position in A–Z, including after a resume. While fetching the index, the phase
shows `index`; during requests and waits, it shows the attempt or
`waiting/retry` with the remaining seconds. These labels follow the interface
language (`--ui-lang es` or `--ui-lang en`).

Press `u` to request an update at any time, even when the catalog is still
fresh. The reader acquires the refresh lease and starts a forced worker as a
separate process, so keys, language changes and navigation keep working while
Cervantes Virtual and Wayback refresh in sequence. The same progress bar shows
the current phase; when the worker finishes, the bar disappears. When a source
refresh stores new data, the reader announces `Catalog updated`. If both
sources fail, the reader shows the failure message instead. If another worker
already owns the lease, the reader does not start a duplicate and says
`An update is already running`.
`--offline` disables the manual update with an explicit notice.

| Key                   | Action                                |
|-----------------------|---------------------------------------|
| `n`, `Enter`, `Space` | Next random refrán                    |
| `l`, `→`              | Next language or multilingual variant |
| `h`, `←`              | Previous language or variant          |
| `c`                   | Next category                         |
| `o`                   | Open the source in the browser        |
| `u`                   | Update the catalog in the background  |
| `?`                   | Show or hide the key map              |
| `q`, `Esc`, `Ctrl-C`  | Quit                                  |

The reader lists the available language codes under the title and boxes the
current one. The caption reads `Other languages` when the codes are translations
of the same entry, and `Language` when the entry only exists in one language.

`l` and `h` rotate the translations of the entry on screen and never replace it
with a different refrán. Multilingual variants come from `sync wayback`; the
starter catalog only has one group with Catalan and English translations. When the
entry has no group, the strip keeps its own language visible and `l` reports that
there are no other versions. Use `--lang` to browse another language.

The reader is skipped, and the command prints once, when `stdout` is redirected,
`stdin` is not a terminal, `--json` is set, `--count` is above 1, `--browser` is
set, or `--plain` is passed. Redirected output contains no escape sequences unless
`--color always` is set, so it stays usable in scripts.

## Common use cases

### Get more than one random refrán

The default count is one. `--count` accepts values from 1 to 20.

```sh
refranero --count 3
```

### Choose a category or language

The default category is `refran`, and the default language is Spanish (`es`).
Available category values are `refran`, `paremia`, `proverbio`, `dicho`,
`adivinanza`, and `cita`.

The starter catalog includes `refran`, `proverbio`, and `dicho` entries. To
query another category, import matching entries first. Use `sync virtual` for
current-portal categories or `sync wayback` for historical `paremia` entries.

```sh
refranero --category proverbio --count 3
refranero --category adivinanza
refranero --lang en
refranero --lang ca
```

The result depends on entries in the local catalog. Refranero does not
translate entries automatically. The starter catalog includes Spanish entries
and one English and one Catalan entry.

If the selected language and category have no local entries, the command
reports that no matching entries are available. Import more records with
`import` or `sync` and try again.

### Print JSON

Use `--json` when another program needs to read the random results. The JSON
includes each entry's ID, text, category, language, source, and provenance
fields.

```sh
refranero --json --count 3
```

### Terminal presentation

The default output adapts to the terminal width and respects the reader's theme.
Styles use named ANSI colors only, so the palette configured in the terminal
stays in control.

| Available width       | Layout                                          |
|-----------------------|-------------------------------------------------|
| 70 columns or more    | Editorial: category eyebrow, rule, quote gutter |
| 40–69 columns         | Compact: same hierarchy without the rule        |
| Fewer than 40 columns | Plain lines with wrapped text                   |
| Redirected output     | Plain text with no escape sequences             |

`--count` above one prints a numbered collection instead of repeated cards.
Every entry keeps the same composition, whether you read it with the default
command, `open`, or `--browser`.

Terminal capabilities also change the output:

- Stored text is printed with control characters, terminal escape sequences and
  bidi overrides removed. Stored records are not modified.
- Interactive terminals show `↗ View source` as an OSC 8 hyperlink. The
  reader omits a URL wider than the terminal; `o` opens the source. One-shot and
  redirected outputs with hyperlinks disabled print the full URL on its own line,
  never wrapped, so it stays copyable.
- `NO_COLOR` set to a non-empty value disables styling and hyperlinks.
- `--json` never changes: no colors, no headers, no extra characters.

Use `--color` to override the automatic decision:

```sh
refranero --color never    # plain text even in a terminal
refranero --color always   # styles even when redirected
refranero --color auto     # default
```

### Open a source in the browser

Use `--browser` to open the source URL for each randomly selected entry:

```sh
refranero --browser
refranero --browser --count 3
```

Use `open` to open a particular local entry by ID. With no ID, `open` selects
a random entry and opens its source URL. The default is a Spanish refrán;
`--lang` and `--category` can change the selection.

```sh
refranero open 12
refranero open
```

### Inspect the local catalog

`stats` prints the SQLite database path, the total number of entries, and
counts grouped by source, language, and category. Inside the interactive
reader, press `s` to open an on-screen breakdown by category and language
with proportional bars without leaving the session.

```sh
refranero stats
```

### Use a separate database

By default, the catalog is stored in the operating system's per-user local data
directory under `refranero/catalog.sqlite3`. Use `--db` to select another
SQLite file. The option is available to all commands.

```sh
refranero --db ./catalog.sqlite3 --offline --count 3
refranero --db ./catalog.sqlite3 stats
```

## Import and refresh data

Both random modes read local data. Interactive startup checks refresh policy and
the lease, and may start a background worker before it reads and displays the
first entry. A non-interactive one-shot prints its entry first, then may schedule
eligible background work. Use `--offline` to skip that work and use only the
local catalog.

Inside the interactive reader, `u` starts a forced update even when both caches
are fresh. The forced worker reuses the same lease, progress channel and
two-source sequence as the automatic refresh, so a manual update never blocks
the interface or competes with a running worker.

The automatic refresh covers two sources on separate cycles:

- **Cervantes Virtual** (24 hours): replaces the current-portal snapshot.
- **Wayback**: the first interactive background refresh (or a forced update)
  imports available roots and language variants across A–Z. It saves each index
  root before requesting its capture, then updates its provenance and saves
  each available variant. A later failure does not discard saved data. The
  cursor advances only after a letter completes without request errors; a
  resumed bootstrap processes all remaining letters through Z in that run.
  Only after bootstrap completion does a later update process one letter per
  run, using the existing root limit and seven-day cycle. It uses the current
  year to select the closest capture.

When the index contains no extracted roots, Refranero accepts it as empty only
when the title identifies the Refranero and the page contains an explicit
no-results marker. Correct letter navigation alone
does not prove that the index is empty. Unknown content and error pages leave the
letter pending, without advancing the cursor. Tests validate this behavior with
fixtures rather than new remote captures.

Wayback requests are sequential and share one client and pacing policy across
the entire run. The minimum delay between requests is 1.2 seconds. HTTP 429,
408, 5xx, connection errors, and timeouts can trigger up to three attempts per
request. `Retry-After` accepts either a number of seconds or an HTTP date. If
that header is missing or invalid, retry waits are 2 and 4 seconds. The
cumulative wait budget is 120 seconds per request. If a requested wait exceeds
that budget, the letter stops with an explicit error. Refranero does not shorten
`Retry-After` or continue with other fichas. Redirects use the same policy, with
a maximum of five hops and HTTPS destinations on Archive.org. Each request has
a five-second timeout in the worker and a 20-second timeout in `sync`.

During waits, the worker renews its lease and publishes activity at least once
per second. If a database write fails or the worker loses its lease, it sends no
next request. Body read and validation errors also stop the letter; Refranero
does not automatically retry body downloads. Variant parsing warnings do not
prevent Refranero from saving other valid variants.

The bootstrap can take longer because it processes all remaining letters through
Z, including when a bootstrap resumes. After bootstrap completion, a later
update processes one letter per run. Closing the reader does not stop a worker
that is already running. Harvested records are
stored only in the local SQLite catalog; Refranero does not add them to the seed
data or distribute them in npm packages or releases.
Non-interactive one-shot output prints before scheduling work. It can refresh due
Cervantes Virtual work when online and the lease is available, but it does not
start the Wayback bootstrap.

Refresh output is appended to a `catalog.refresh.log` file next to the SQLite
database. While the reader is open, the worker publishes its progress and the
reader draws a status bar with the phase, a block bar, the percentage and the
completed units. The catalog runs in WAL mode when the filesystem supports it;
otherwise readers can wait up to five seconds while the worker commits.

Current-portal entries use the per-entry reference in the page's `blockquote`
`cite` attribute. Refranero validates the host and upgrades HTTP references to
HTTPS. If a page has no safe `cite` value, Refranero falls back to the category
page. The category URL used during import is retained in `original_url`.

When upgrading an existing catalog, Refranero migrates links in the bundled
starter records and marks the current-portal snapshot as stale. Run
`refranero sync virtual --limit 50` once to replace that snapshot immediately
using the explicitly requested per-page limit. Automatic refresh does not apply
that limit. This replaces prior
`cervantes_virtual` entries but leaves CVC/Wayback records untouched. Otherwise,
the next online random read schedules the refresh in the background.

Only the random command schedules this automatic refresh. `open`, `stats`,
`import` and `sync` do not schedule it. An explicit `sync` command always makes
its own network requests.

### Import a local JSON file

`import` adds validated records from a JSON array. See
[`data/import-example.json`](./data/import-example.json) for the required
fields and format. Optional provenance fields are `original_url`,
`captured_at`, and `group_id`. Imports are idempotent for matching text,
category, language, and source records. A single import file can contain at
most 10,000 records.

```sh
refranero import data/import-example.json
```

### Import current Cervantes Virtual pages

These commands make network requests. Without `--kind`, `sync virtual` fetches
the five supported thematic pages and replaces the current
`cervantes_virtual` snapshot. With `--kind`, it fetches one category and adds
unseen entries. The default limit is 20 per page; the maximum is 50.

```sh
# Refresh all five supported categories.
refranero sync virtual

# Import only one category.
refranero sync virtual --kind refran --limit 20
refranero sync virtual --kind proverbio --limit 20
refranero sync virtual --kind adivinanza --limit 20
```

Supported `--kind` values are `refran`, `proverbio`, `dicho`, `adivinanza`,
and `cita`. `paremia` is a catalog category, but it is not a current-portal
page type.

### Import a historical CVC index through the Wayback Machine

`sync wayback` looks up an archived alphabetical index, imports its Spanish
paremia entries, and follows each archived ficha's language links. For each
linked language with an available HTTP 200 capture, it imports only the primary
`Enunciado` text, not the full ficha. The defaults are letter `A`, year `2020`,
and limit `20`. The letter must be one ASCII letter. The year must be from 1996
through 2100, and the limit must be from 1 through 50.

```sh
refranero sync wayback --letter A --year 2020 --limit 20
refranero --category paremia
```

`--limit` counts unique Spanish root fichas (`Par` IDs), not the total number of
language records. Each language can have its own capture timestamp. A missing
capture is skipped. A transient request or parse failure produces a warning;
the command keeps records it retrieved successfully. Repeating the command is
safe because imports are idempotent. If the Spanish ficha is unavailable, the
Spanish index entry is kept, but the command cannot discover its language links.

`--offline` disables the automatic background refresh for random reads. It
does not turn an explicit `sync` command into an offline operation. `sync`
always requests remote pages.

## Command reference

### Random selection

- `refranero` or `refranero random`: open the interactive reader in a terminal,
  or print random local entries when the output is redirected. The default is one
  Spanish `refran`.
- `--count <N>`: choose 1–20 entries. The default is `1`.
- `--category <CATEGORY>`: filter random results and random `open` selections.
  The default is `refran`.
- `--lang <CODE>`: filter by language code, such as `es`, `en`, or `ca`. The
  default is `es`.
- `--ui-lang <es|en>`: select the interface language independently from `--lang`.
  Without the flag, the first variable set among `LC_ALL`, `LC_MESSAGES` and
  `LANG` decides the interface language. A value that names English or Spanish
  selects that language; any other value selects Spanish.
- `--json`: print random results as JSON instead of terminal-friendly text.
- `--color <auto|always|never>`: control ANSI styling. The default is `auto`.
- `--plain`: print once and exit instead of opening the interactive reader.
- `--browser`: open the source URL for each random result. The default is off.
- `--offline`: skip automatic refresh scheduling for random reads. The default
  is off.

### Catalog commands

- `open [ID]`: open an entry by ID, or select and open a random Spanish
  refrán when no ID is given.
- `stats`: show local catalog totals by source, language, and category. This
  command does not make a network request.
- `import <FILE>`: add validated records from a local JSON array. The maximum
  is 10,000 records per file.
- `sync virtual`: import current Cervantes Virtual entries. The default is all
  five pages and 20 entries per page.
- `sync wayback`: import Spanish root entries and available language variants
  from a historical CVC alphabetical index. `--limit` counts unique Spanish
  root fichas. The defaults are letter `A`, year `2020`, and limit `20`.

### General options

- `--db <PATH>`: use a specified SQLite database file. The default is in the
  per-user local data directory.
- `--help` and `--version`: show command help or the installed CLI version.

For all parser-level details, run `refranero --help` or `refranero sync --help`.

## Data and known limitations

- The starter catalog contains 16 entries: 14 Spanish, one English, and one
  Catalan. Other languages depend on imported local data.
- Three Spanish starter entries from the retired CVC Refranero use verified
  Wayback snapshots. The English and Catalan starter entries use active
  references from Idiomingo and PCCD. Their retired CVC URLs remain in
  `original_url` as provenance. The source label identifies the original
  collection; `source_url` is the link opened by the browser. The original CVC
  pages may return 404 because that site has been retired.
- Current Cervantes Virtual imports extract saying text from page blockquotes
  and use each blockquote's validated `cite` reference. They fall back to the
  category page only when the page does not provide a safe reference. The
  citation can open the source work or author portal instead of a standalone
  entry page. The CLI prints the refrán before the browser opens the reference.
- Historical CVC index entries are classified as `paremia` because the index
  includes different subtypes. Historical imports do not extract full ficha
  content; linked language variants contribute only their primary `Enunciado`
  text.
- `sync virtual` is limited to 50 entries per selected page. `sync wayback` is
  limited to 50 unique Spanish root fichas per letter. Each root can add linked
  language variants, so saved records can exceed `--limit`; this limit counts
  root fichas, not network requests. Refranero is not a bulk-crawling tool.
  Respect each site's robots rules, rate limits, and terms.
- Refranero does not deduplicate across different sources because that could
  remove provenance.
- Online imports depend on external sites and their page structures. The old
  CVC Refranero pages are no longer available live; the starter catalog uses
  verified Wayback captures or active reference pages instead.

## Architecture

```text
src/
  main.rs       CLI commands and orchestration
  domain.rs     Category and saying types
  store.rs      Validated SQLite catalog
  ingest.rs     Cervantes Virtual and Wayback import adapters
  refresh.rs    Background refresh policy and Wayback cycle
  session.rs    Interactive reader: terminal lifecycle and key handling
  presentation/ Terminal composition: renderer, screen, theme, labels, sanitization

data/seed.json               Small offline starter catalog
data/import-example.json     Local import format example
npm/wrapper/                 Cross-platform npm launcher
npm/platform/                Native platform package template
scripts/                     Release package preparation
.github/workflows/           CI and release workflows
```

The executable is a native Rust binary. The npm package provides a Node.js
launcher that selects the matching platform package and forwards arguments
and exit codes. It does not download binaries during installation.

The published native package targets are `darwin-arm64`, `darwin-x64`,
`linux-arm64` and `linux-x64` (glibc), `win32-arm64`, and `win32-x64`. Linux
musl is not currently supported.

### Diagrams

The Mermaid diagrams below and in the linked source files render directly on
GitHub. The standalone HTML diagrams also open directly in a browser with no
build step or local server. GitHub displays HTML links as source code rather
than rendered figures; download an HTML file or clone the repository to view it
as a diagram. HTML diagram text loads Geist and Instrument Serif from Google
Fonts; offline, each page uses the system font fallback.

The architecture diagram is embedded here and matches its Mermaid source file.
Non-interactive random reads the catalog directly and may schedule background
work without entering the session; interactive mode reads locally and can
schedule background work; explicit `sync` dispatches directly to ingest adapters.
`update.rs` orchestrates refresh work and invokes worker callbacks in `main.rs`;
those callbacks receive import results and persist records and progress through
the catalog. A resumed Wayback bootstrap processes all remaining letters through
Z; only after bootstrap completes does a later update process one letter per run.

```mermaid
flowchart TB
subgraph terminal[Terminal layer]
main[CLI entry<br/>main.rs]
session[Interactive session<br/>session.rs and presentation/]
end

subgraph core[Core engine]
catalog[(Local SQLite catalog<br/>store.rs; seed.json compiled in)]
update[Update orchestration<br/>update.rs; resumed bootstrap through Z, then one letter per later update]
policy[Refresh policy<br/>refresh.rs<br/>Daily Cervantes Virtual; weekly Wayback<br/>5-minute lease; incremental Wayback cap: 10 entries]
ingest[Ingest adapters<br/>ingest.rs; parse HTML into records]
end

callbacks[Worker callbacks<br/>main.rs]

subgraph external[External sources]
virtual[Cervantes Virtual<br/>current thematic pages]
wayback[Wayback Machine<br/>archived CVC alphabetical index]
end

main -->|non -interactive random: read locally|catalog
main -->|interactive command|session
session -->|read locally|catalog
main -.->|schedule background worker without session|update
session -.->|schedule background worker|update
main -->|explicit sync|ingest
main -->|explicit sync: persist imports|catalog
update -->|consult cadence and limits|policy
update -->|orchestrate selected imports|callbacks
callbacks -->|invoke selected imports|ingest
ingest -->|fetch current pages|virtual
ingest -->|fetch archived index and fichas|wayback
ingest -.->|import results|callbacks
callbacks -.->| persist records and progress|catalog
```

Mermaid source files:

- [Internal architecture Mermaid source](docs/diagrams/architecture-internal.mmd) — modules,
  catalog, refresh policy, adapters, and external sources.
- [Reading-flow Mermaid source](docs/diagrams/sequence-reading-flow.mmd) — local-first response and
  conditional background refresh.
- [Distribution-pipeline Mermaid source](docs/diagrams/distribution-pipeline.mmd) — tagged releases,
  assets, registry publishing, and install paths.

Standalone HTML diagrams:

- [`architecture-internal.html`](docs/diagrams/architecture-internal.html) —
  the module bands, the catalog as the only writer target, and the two network
  adapters.
- [`sequence-reading-flow.html`](docs/diagrams/sequence-reading-flow.html) — a
  read served from the local catalog while a refresh worker runs in the
  background.
- [`distribution-pipeline.html`](docs/diagrams/distribution-pipeline.html) —
  one release tag feeding crates.io, npm, and the container image.

## Set up the AI agent instructions

The repository guidance for coding agents lives in
[`.agents/AGENTS.md`](.agents/AGENTS.md). Agent tools look for that guidance
under different names, so this repository uses
[AgentSync](https://github.com/dallay/agentsync) to generate the expected
entry points as symlinks. The root `AGENTS.md` is one of those generated
links, and it is not tracked in Git.

Run AgentSync once after a fresh clone to create the links:

```sh
npx --yes @dallay/agentsync@latest apply
```

The command creates the root `AGENTS.md` symlink and the equivalent links for
the other supported tools. It also refreshes the managed block of `.gitignore`
so the generated links stay untracked. Verify the result with:

```sh
npx --yes @dallay/agentsync@latest status
```

A successful run reports `Status: All good`. When AgentSync is already
installed globally, use `agentsync apply` and `agentsync status` instead.

## Releases

Release Please tracks Conventional Commits on `main`. After a release pull
request is approved and merged, it creates a version tag and GitHub Release.
The release workflow publishes the Rust crate to crates.io, the six native
npm packages and npm wrapper with provenance, and multi-architecture images
to Docker Hub and GHCR. The publish steps are drawn in the
[distribution diagram](docs/diagrams/distribution-pipeline.html).

## Data provenance, legal boundaries, and attribution

- [CVC Refranero Multilingüe (Wayback snapshot, 2026-10-11)](https://web.archive.org/web/20261011222412/https://cvc.cervantes.es/lengua/refranero/)
  is separate from the Biblioteca Virtual Miguel de Cervantes.
- [Biblioteca Virtual Miguel de Cervantes — Refranes](https://www.cervantesvirtual.com/portales/refranes_dichos_proverbios_citas_adivinanzas/refran/)
- [Biblioteca Virtual Miguel de Cervantes — Terms](https://www.cervantesvirtual.com/marco-legal/)
- [Idiomingo — He that would learn to pray, let him go to sea](https://idiomingo.com/proverbs/he-that-would-learn-to-pray-let-him-go-to-sea)
- [PCCD — Si vols a Déu pregar, fica't en la mar](https://pccd.dites.cat/p/Si_vols_a_D%C3%A9u_pregar%2C_fica%27t_en_la_mar)
- [Wayback Machine availability API](https://archive.org/wayback/available)
- [Wiktionary — Spanish proverbs](https://en.wiktionary.org/wiki/Category:Spanish_proverbs) — 247 article titles captured on 2026-12-27 through the MediaWiki API. Each record links to its original article for attribution.
- [Wiktionary copyright policy](https://en.wiktionary.org/wiki/Wiktionary:Copyrights) and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Wikiquote — Categoría:Refranes en español](https://es.wikiquote.org/wiki/Categor%C3%ADa:Refranes_en_espa%C3%B1ol) and [Wikcionario — Categoría:ES:Refranes](https://es.wiktionary.org/wiki/Categor%C3%ADa:ES:Refranes) — 6.220 + 181 net new proverbs captured on 2026-12-28 through the MediaWiki API, deduplicated against the rest of the catalog. Each record links to its original page for attribution.
- Sbarbi, *Diccionario de refranes, adagios, proverbios, modismos, locuciones y frases proverbiales de la lengua española* (Madrid, 1922; author died in 1910, public domain in Spain) — 20.317 net new entries (17.682 with gloss) extracted on 2026-12-28 from the Internet Archive scans ([volume I](https://archive.org/details/diccionarioderef01sbaruoft), [volume II](https://archive.org/details/diccionarioderef02sbaruoft)) and their ABBYY OCR, deduplicated against the rest of the catalog. Each record links to its scanned page. Provenance and method in [`data/sbarbi-attribution.md`](data/sbarbi-attribution.md).

The source code is MIT licensed. That license does **not** cover third-party
page content or compilations. The Biblioteca Virtual Miguel de Cervantes's
terms distinguish personal storage from redistribution and claim protection
of its databases. Historical availability on archive.org does not remove the
original copyright or database rights. **Do not distribute data from a source
without the rightsholder's authorization.** The separate `data/wiktionary.json`, `data/wikiquote.json` and
`data/wikcionario.json` collections are shared under CC BY-SA 4.0; its records contain the article titles
and links, without definitions or other page content. Its distinct licensing is
documented in [`data/wiktionary-attribution.md`](data/wiktionary-attribution.md)
and [`data/wikiquote-attribution.md`](data/wikiquote-attribution.md).
The `data/sbarbi-*.json` entries and glosses are public domain (see above); the 1922 edition's prologue and editorial material were not copied. Other imported data may have different rights and is not covered by the MIT
software license or Wiktionary's license. Users are responsible for ensuring
that their private imports comply with applicable terms.
