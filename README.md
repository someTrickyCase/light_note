# Light Note

[![ci](https://github.com/someTrickyCase/light_note/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/someTrickyCase/light_note/actions/workflows/ci.yml)
[![coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/someTrickyCase/light_note/badges/coverage.json)](https://github.com/someTrickyCase/light_note/actions/workflows/ci.yml)

Offline browser-based editor for theatrical lighting show technical documentation.
Single static HTML file as output — no backend, no CDN, no external resources at runtime.

## Features

- **General** — always-on first tab: title, city, stage / venue, document date, running time, logo, creative team (role + name)
- **Departments** — Lighting, Video, Sound, Rigging, one tab each. Turn a department on or off per project with the checkboxes in the header menu (☰ → Отделы / Departments)
- **Lighting setup** — console, installation and focus time, staff (per role, with auto-sum and capacity notes)
- **Plots** — base + show (JPG/PNG capture)
- **Fixture gallery** — mosaic that keeps every photo's shape (no cropping), tags and captions; click opens a full-screen carousel (‹ ›, arrow keys, swipe)
- **Additional fixtures** — a table with the Capture "Fixture report" fields (unit, channel, name, qty, patch, mode, and a details panel for the rest), filled by hand or with "Import from Capture" (the .htm report). The document shows only the filled columns, plus totals: units, weight, power
- **Cue list** — grandMA2 XML import, auto-numbering, fade, trigger (Go/Follow/Time), description, macro command
- **Commentary** — markdown editor with toolbar (bold, italic, H3, list, quote, link)
- **Video, Sound, Rigging** — setup time, crew, equipment (or soffit heights), plots, photos, cue list, notes. Text and images only: media files are never embedded, their lists keep metadata only
- **Department headings** — in the document, each department with content starts with its own heading
- **Choose what to print or download** — Print and Download open a dialog with one checkbox per department: all of them for the full document, or only the ones you need. A partial export still holds the whole project
- **Export** — single-file HTML (CSS inlined, photos embedded as base64, interactive carousel via inline vanilla JS)
- **Open & edit an export** — "☰ → Импорт → Открыть HTML…" (or drop the .html on the window) loads the project back from an exported file, pictures included. Works for files exported by this version and newer.
- **Autosave** — IndexedDB (project + images as Blobs), saves coalesced, nothing leaves the browser
- **Themes and fonts** — five themes (Графит by default, Полночь, Вольфрам, Светлая, Бумага), chosen in the header menu (☰) and remembered. Fonts are built in (offline): Oswald headings, Yeseva One show title, Arimo or Old Standard TT text. The exported HTML opens in the theme you chose; print always stays white. Both use the chosen font.
- **Adaptive layout** — desktop and mobile (≤600px), tablet (≤900px)
- **Print styles** — A4 portrait; sections follow each other, headings stay with their content, table rows and photo tiles are not split, table headers repeat on each page
- **Accessible** — images, chips, drop zones and the header menu work with the keyboard; destructive actions ask first
- **Russian and English** — switch in the header menu (☰ → Язык) (Russian by default, remembered). The exported document is written in the current language. Phrases: `src/i18n/locales/<lang>.js`, `<lang>.departments.js` and `<lang>.fixtures.js`

## Tech stack

- **React 18** + **ReactDOM** (`renderToStaticMarkup` for export)
- **Vite 5** — bundler, dev server, HMR
- **Plain CSS** with design tokens in `:root` — no CSS frameworks
- **IndexedDB** for the project and its images (photos, plots, logo)
- No state-management libraries (custom reducer + context)
- No router (single-page)

## Project structure

```
.
├── src/
│   ├── components/   — UI kit: Badge, Button, Chip, ChoiceDialog,
│   │                   ConfirmButton, EmptyState, Field, FileDrop,
│   │                   GrowTextarea, Lightbox, Menu, Tabs, Toast,
│   │                   Toaster, cn
│   ├── editor/       — left-panel sections (input)
│   ├── doc/          — DocumentView + subcomponents (rendered output)
│   ├── i18n/         — dict, translate, I18nProvider,
│   │                   locales/ (<lang>.js, <lang>.departments.js,
│   │                   <lang>.fixtures.js)
│   ├── state/        — model, reducer, meta, departments,
│   │                   departmentImages, fixtures, savedProject,
│   │                   storage (IDB),
│   │                   idb, ProjectProvider
│   ├── utils/        — files, toast, ma2 parser, capture parser,
│   │                   storageQuota,
│   │                   useSpaceWarning, exportHtml, exportScript,
│   │                   projectFile, imageKey, useHtmlDrop, appearance,
│   │                   formatDate
│   ├── styles/       — index, tokens, fonts, base, components, layout,
│   │                   document, print
│   ├── fonts/        — bundled .woff2 fonts + LICENSE.txt
│   ├── App.jsx       — shell: header, editor tabs, preview
│   ├── Topbar.jsx    — the header menu
│   ├── OutputDialog.jsx — department choice for Print and Download
│   └── main.jsx
├── tests/            — Vitest tests, run in a real browser
├── scripts/
│   ├── postbuild.js  — after the build: classic defer script, no CSS link
│   ├── eslintLocal.js, styleRules.js — code style rules (no comments, ASCII, 80 chars)
│   ├── eslintRules.js — the rule sets used by eslint.config.js
│   ├── checkStyle.js — the same style checks for CSS and index.html
│   └── coverageBadge.js, writeCoverageBadge.js — the coverage badge
├── docs/             — ARCHITECTURE.md, TOKENS.md, I18N.md, KNOWN_ISSUES.md
├── dist/             — production build output (gitignored)
├── index.html        — entry point
├── eslint.config.js  — which lint rules apply to which files
├── vite.config.js    — IIFE build; inlineCssPlugin inlines the CSS
└── vitest.config.js  — test setup and the coverage list
```

## Requirements

- **Node.js 22+** (`npm run lint` needs `fs.globSync`; CI uses Node 24)
- **npm** (or any compatible package manager)

## Install

```bash
npm install
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite dev server with HMR at <http://localhost:5173> |
| `npm run build` | Production build into `dist/` (single IIFE bundle, CSS inlined via custom Vite plugin) |
| `npm run preview` | Serve `dist/` locally for final verification |
| `npm run lint` | Strict ESLint check (`eslint.config.js`) plus `scripts/checkStyle.js` for CSS/HTML; `npm run lint:fix` applies safe autofixes |
| `npm test` | Vitest in a real headless browser (`npm run test:watch` for watch mode) |
| `npm run test:coverage` | Tests + coverage report in `coverage/` (fails below 95%) |

## Build output

`npm run build` produces:

```
dist/
├── index.html          # entry + CSS + fonts, ~258 KB gzip
├── light-note.js       # IIFE bundle with React + app, ~98 KB gzip
└── (no .css)           # CSS is inlined into <style> in index.html
```

The custom Vite plugin (`inlineCssPlugin` in `vite.config.js`) inlines all CSS into the HTML during build, so the final file works from `file://` without cross-origin issues. The bundled fonts (`src/fonts/`) are inlined too, because `file://` allows no network; they are most of `index.html` (~252 KB). Then `scripts/postbuild.js` swaps the module `<script>` for a classic `defer` script, drops the stylesheet `<link>` and deletes the leftover `light-note.css`.

## Run / deploy

`dist/` is **fully static** and works in three modes:

1. Open `dist/index.html` directly via `file://` — no server required.
2. Drop into any static host (GitHub Pages, Netlify, S3, nginx).
3. Embed inside a larger app via `<iframe>`.

The exported single-file HTML (header menu ☰ → Экспорт → Скачать HTML; in English: Export → Download HTML) is a self-contained document with inlined CSS, base64 photos, and an inline `<script>` (~3 KB) for the full-screen carousel.

## Data storage

- **IndexedDB** — the project JSON and every image (photos, plots, logo) as a Blob under a stable key. One project per origin. The browser is asked to keep the data persistent.
- **Migration** — projects from v0.3 and older (localStorage) are moved to IndexedDB once, on first load, and checked before the old copy is removed.
- **No compression** — images are stored and exported exactly as uploaded (PNG stays PNG). Big camera photos make big exports: ~10 MB per 24 MP photo.
- **Low-space warning** — a toast that stays until closed when less than 1 GB of browser storage is left (from `navigator.storage.estimate()`).
- **localStorage** — only UI settings: locale (`tld.locale.v1`), theme (`tld.theme.v1`) and font (`tld.font.v1`).

No data leaves the browser. Clearing site data erases everything.

## Git workflow

This project uses **trunk-based development** with short-lived feature branches.

### Branching

- `main` — always releasable; protected. Direct pushes are blocked.
- Every PR closes an issue and changes at most 400 lines. See `CLAUDE.md` → "PR pipeline".
- `features/<short-name>` — feature branches (e.g., `features/ma2-import`, `features/indexeddb-storage`). Branched from `main`, merged back via PR.
- `hotfix/<short-name>` — urgent fixes branched from `main`.

Branch names use lowercase kebab-case. Keep them descriptive but short.

### Commits

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short summary>

<body>

<footer>
```

**Types:**

| Type | When to use |
|---|---|
| `feat` | New user-visible feature |
| `fix` | Bug fix |
| `refactor` | Code change without behavior change |
| `style` | Formatting, missing semicolons, etc. (no logic change) |
| `docs` | Documentation only |
| `test` | Adding or fixing tests |
| `chore` | Tooling, dependencies, configs |

**Scopes** (optional): `cues`, `fixtures`, `gallery`, `storage`, `export`, `i18n`, `quota`, `editor`, `doc`, `css`, `vite`.

**Examples:**

```
feat(cues): import grandMA2 XML with cmd/description parsing
fix(storage): auto-offload binaries to IDB on QuotaExceededError
refactor(editor): replace fixtures table with collapsible list
docs: document MA2 parser behaviour
chore(deps): bump vite to 5.4.21
```

Rules:

- Imperative mood in subject ("add", not "added").
- Subject ≤ 72 chars, no trailing period.
- Body explains *why*, not *what* (the diff shows the *what*).
- Reference issues in footer: `Closes #42`, `Refs #15`.

### Pull requests

1. Branch from `main`: `git checkout -b features/<name>`
2. Commit in logical chunks (one feature/fix per commit when possible).
3. Push and open a PR against `main`.
4. PR title follows Conventional Commits.
5. PR description: **what** changed, **why**, screenshots for UI changes, manual test steps.
6. Self-review the diff before requesting review.
7. Squash-merge with the PR title as the squash commit message (or rewrite via GitHub UI).
8. Delete the branch after merge.

### Releases

Tag with [SemVer](https://semver.org/) from `main`:

```bash
git tag -a v0.5.0 -m "v0.5.0"
git push origin v0.5.0
```

`dist/` for a release is the artifact published to the static host.

## Development tips

- The **editor** and **preview** are siblings in `App.jsx` — any change in `src/editor/*` updates the left panel live, any change in `src/doc/*` updates the right panel.
- Most components take their values from the project context (`useProject()`); mutate through `useDispatch()`.
- After modifying `src/i18n/locales/*.js`, no rebuild needed beyond HMR.
- To test the export flow: choose ☰ → Export → Download HTML (Print / PDF is in the same group), open the downloaded file in a separate browser tab. It has no JS dependencies on the dev environment.

## Documentation

- `docs/ARCHITECTURE.md` — code map, how to add a section, how to add a language
- `docs/TOKENS.md` — design tokens
- `docs/I18N.md` — translation dictionary
- `docs/KNOWN_ISSUES.md` — known bugs, cleanup backlog, testing status

### Tests

Tests run in a real browser through Vitest browser mode + Playwright, because IndexedDB, Blob and XML parsing must be real (fake DOMs have given false passes here before).
The browser is `CHROMIUM_PATH` if set, otherwise Brave from snap, otherwise Playwright's own Chromium (`npx playwright install chromium` once).

The coverage badge at the top shows line coverage on `main`. After every push to `main`, the `badge` job in `.github/workflows/ci.yml` turns `coverage/coverage-summary.json` into a [shields.io endpoint](https://shields.io/badges/endpoint-badge) file (`scripts/writeCoverageBadge.js`, colours in `scripts/coverageBadge.js`) and commits it as `coverage.json` to the `badges` branch. Only that job may write, and only to that branch.

