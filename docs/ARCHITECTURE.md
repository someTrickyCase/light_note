# Architecture

## Hard constraints

These shape every decision in the codebase. Breaking one breaks the product.

1. **Works from `file://`, fully offline.** No CDN, no network at runtime. Fonts are bundled (`src/fonts/`, inlined by the build).
   - That is why the build is a single **IIFE** bundle, not ES modules: Chrome/Brave block module imports on `file://`.
   - That is why all CSS is inlined into `<style>` (see `inlineCssPlugin` in `vite.config.js` and `scripts/postbuild.js`).
2. **The exported document is one self-contained `.html` file**: inlined CSS, base64 images, and a small vanilla-JS runtime. No React in the export.
3. **No data leaves the browser.** No backend, no analytics.
4. **A document, not a media store.** A project holds only text and images. Video, audio, PDF and other files are never embedded; lists of them keep metadata only (file name, format, length).

## Code map

```
src/
├── main.jsx                 # entry: snapshots page CSS into globalThis.__INJECTED_CSS__ (for export), applySaved() (appearance.js), mounts <App>
├── App.jsx                  # Shell: Topbar + Editor (left, tabs; DEPARTMENT_EDITORS) + Preview (right) + Toaster
├── OutputDialog.jsx         # Print / Download HTML first ask which departments (one checkbox per department that is on; empty ones start unticked, nothing ticked = button off); print hides the others via `data-print-off` on <html>, export passes `departments`
├── Topbar.jsx               # one burger menu: Import (new / open HTML) · Export (download / print) flyouts, a "Departments" heading with a checkbox per department, Theme · Font · Language flyouts; replace dialog, drop .html on the window
├── fonts/                   # bundled .woff2 files (+ LICENSE.txt), inlined by the build
├── components/              # UI kit, no project knowledge
│   ├── Button, Badge, Field, EmptyState, Toast
│   ├── Chip.jsx             # not used anywhere (see KNOWN_ISSUES)
│   ├── Toaster.jsx          # renders the toast queue via useSyncExternalStore
│   ├── ConfirmButton.jsx    # two-click confirm (used instead of window.confirm)
│   ├── ChoiceDialog.jsx     # modal question on <dialog> with several choices + cancel
│   ├── Menu.jsx             # burger menu: role="menu", items may have a flyout submenu (one at a time; opens on hover, closes when the pointer leaves its top item), checkbox / disabled items, WAI-ARIA keyboard
│   ├── Tabs.jsx             # WAI-ARIA tabs, underline style (← → wrap, Home/End); the caller renders the panel
│   ├── FileDrop.jsx         # drag & drop / picker; files as is (no compression) + pixel size
│   ├── GrowTextarea.jsx     # auto-height textarea (forwardRef)
│   ├── Lightbox.jsx         # full-screen carousel on <dialog>: ‹ › / ← → / swipe, wraps around
│   └── cn.js                # className joiner
├── editor/                  # LEFT panel: input forms, read useProject(), write useDispatch()
│   ├── MetaSection          # General tab, 1: show name, city, stage, document date, runtime, logo
│   ├── TeamSection          # General tab, 2: creative team, role + name (TableBlock, rows change via TEAM_*)
│   ├── TimesSection (Lighting 1: console, installation, focus), StaffSection (CrewBlock: role + qty list with a total, any department), PlotsSection,
│   ├── GallerySection, FixturesSection (Lighting 4: a grid of the main columns, one line per fixture unit; ▸ opens a details panel with the other fields and move / delete), CuesSection, CommentarySection
│   ├── CaptureImport.jsx    # "Import from Capture" button of FixturesSection: parseCaptureReport → FIX_REPLACE (asks first when the list has rows), toast with the count or the error
│   ├── CueRow.jsx           # one foldable cue of CuesSection: head with preview, fields, move / delete
│   ├── VideoSection         # Video tab, like SoundSection: 1 setup time, 2 crew, 3 equipment, 4 plots, 5 photo gallery (ImageListBlock), 6 cue list (TableBlock); then 7 DepartmentNotes
│   ├── SoundSection         # Sound tab, 1: setup time (DepartmentSetup), 2: crew (CrewBlock), 3: equipment (DepartmentEquipment), 4: plots, 5: gallery (ImageListBlock), 6: cue list (TableBlock), 7: DepartmentNotes
│   ├── DepartmentSetup.jsx  # block 1 "Setup" with the time field of any department (DEPT_TIME; Video, Sound, Rigging)
│   ├── DepartmentEquipment.jsx # equipment block of any department: TableBlock with doc/equipmentColumns.js, shared `equipment.*` phrases (Sound, Video)
│   ├── RiggingSetupSection  # Rigging tab, 1: time to rig (DepartmentSetup), 2: soffit heights (TableBlock), 3: crew (CrewBlock), 4: plots, 5: gallery (ImageListBlock), 6: cue list (TableBlock), 7: DepartmentNotes
│   ├── ImageListBlock.jsx   # any number of images with captions (drop / pick, caption, delete; `grid` = tiles); DEPT_ROW_IMAGES_ADD
│   ├── DepartmentNotes.jsx  # numbered markdown notes block of any department (DEPT_NOTES)
│   ├── TableBlock.jsx       # reusable list editor: rows fold open, add / edit / move / delete; `long` columns are multi-line and take the whole row; labels from one i18n prefix (VideoSection, RiggingSetupSection, TeamSection use it; rows change via DEPT_ROW_* or TEAM_*)
│   ├── MarkdownEditor.jsx   # markdown toolbar + textarea + hint; every notes field uses it (CommentarySection, DepartmentNotes)
│   └── GroupTitle.jsx
├── doc/                     # RIGHT panel: the document. Pure function of `project`
│   ├── DocumentView.jsx     # composes all Doc* sections; used by preview AND export
│   ├── DocHeader (General: title + byline; team members with a name as "role: name"), DocTimes (Lighting tiles: installation, focus, console), DocStaff (DocCrew: crew table with a total, any department), DocPlots, DocGallery,
│   ├── DocDepartment        # one department block: heading (`dept.<id>`) + its sections, `data-dept` for print; nothing when off or (not Lighting) without content
│   ├── departmentContent.js # hasDepartmentContent(project, id): would the department show anything (used by DocDepartment and the output dialog)
│   ├── DocLighting          # the Lighting sections (times, staff, plots, gallery, fixtures, cues, commentary)
│   ├── DocFixtures          # every filled fixture row; only columns with data (Qty only when not all 1); footer: units, kg, W/kW (fixtureTotals.js)
│   ├── fixtureColumns.js    # FIXTURE_FIELDS: Capture "Fixture report" columns + qty (shared with state/fixtures.js and the editor)
│   ├── DocCues, DocCommentary, DocFooter
│   ├── DocTable.jsx         # reusable document table, empty columns hidden (DocVideo, DocRiggingSetup, DocSound use it)
│   ├── *Columns.js          # table columns shared by editor, document and migrations: teamColumns (meta.team), videoColumns (video cues), riggingColumns (soffits, crew, rigging cues), equipmentColumns, soundColumns
│   ├── DocVideo             # like DocSound: setup time, crew, equipment, plots, photos (DocImageList), cue list (then DocDepartmentNotes); hidden when Video is off
│   ├── DocSound             # "Sound: setup" time tile + crew + equipment (DocDepartmentEquipment) + plots + gallery + cue list (then DocDepartmentNotes); hidden when empty or Sound is off
│   ├── DocDepartmentSetup   # "<Department>: setup" time tile of any department; hidden when the time is empty
│   ├── DocDepartmentEquipment # "<Department>: equipment" table of any department; hidden when empty or the department is off
│   ├── DocRiggingSetup      # "Rigging: setup" time tile + soffit table + crew + plots + gallery + cue list; hidden when empty or Rigging is off
│   ├── DocImageList.jsx     # figures with captions + carousel (data-zoom-group; `grid` = tiles); data-ln-ref from imageKey.department
│   ├── DocDepartmentNotes   # "<Department>: notes" section of any department
│   │                        # every notes section renders with MarkdownText.jsx
│   ├── MarkdownText.jsx     # <div class="doc__commentary"> with renderMarkdown output (commentary + every notes section)
│   ├── ZoomImage.jsx        # <button class="doc__zoom" data-title data-caption> around an image; opens the Lightbox
│   └── markdown.js          # tiny markdown → HTML renderer for every notes section, via MarkdownText (escapes HTML first)
├── state/
│   ├── model.js             # emptyProject(), uid(), STORAGE_KEY, SCHEMA_VERSION
│   ├── reducer.js           # projectReducer: table of handlers, the ONLY place project state changes
│   ├── meta.js              # migrations of meta (team, runtime) and times (used by savedProject.js#migrateProject)
│   ├── departments.js       # migrations of departments / departmentsOff / each department part, newRow (used by savedProject.js#migrateProject)
│   ├── fixtures.js          # newFixture, migrateFixtures (fields from doc/fixtureColumns.js) (used by savedProject.js#migrateProject)
│   ├── departmentImages.js  # DEPARTMENT_IMAGES; mapImageList, mapDepartments: visit every department image
│   ├── ProjectProvider.jsx  # context: useProject(), useDispatch(), useProjectLoading()
│   ├── storage.js           # createStorage(): load (migrations, one-time localStorage → IDB move) / save (queued, IDB only); `storage` = the app instance; a factory, so every test gets a fresh one
│   ├── savedProject.js      # shared by storage.js and utils/projectFile.js: migrateProject (+ normalizers), isKnownVersion, addPhotoSizes, mapBinaries (visit every image of a project)
│   └── idb.js               # minimal IndexedDB wrapper: "project" + "blobs" stores
├── i18n/
│   ├── dict.js              # DICT, SUPPORTED_LOCALES (ru = default), LOCALE_NAMES
│   ├── locales/             # ru.js, en.js — the phrases, one file per language; <lang>.departments.js — department phrases, <lang>.fixtures.js — fixture phrases, both spread into it
│   ├── translate.js         # makeTranslator(locale) → { t, tn } without React (export, utils)
│   └── I18nProvider.jsx     # useT() → { t, tn, locale, setLocale }; sets <html lang> and the tab title
├── utils/
│   ├── capture.js           # parseCaptureReport(html): Capture "Fixture report" → { fixtures (one per unit, Qty 1, via migrateFixtures), error: null | "empty" | "notReport" | "noFixtures" }; columns by header name
│   ├── ma2.js               # parseMA2(xml): grandMA2 XML → { cues, fixtures, warnings: [{ code }] }
│   ├── exportHtml.jsx       # renderExportHTML(project) → Promise<string>; exportDocument() downloads it
│   ├── projectFile.js       # project data inside the export: renderProjectData(), readProjectFromHTML()
│   ├── imageKey.js          # stable image keys (photo:<id>, plot:<which>, logo, <department>.<list>:<id>) shared by IDB, data-ln-ref, export
│   ├── useHtmlDrop.js       # hook: an .html dropped on the window (outside drop zones)
│   ├── appearance.js        # theme (5) and font (sans/serif): <html data-theme data-font>, saved in localStorage, useAppearance()
│   ├── exportScript.js      # EXPORT_RUNTIME_JS: vanilla JS twin of Lightbox for the export
│   ├── files.js             # readAsDataURL, measureImage, escapeHtml
│   ├── formatDate.js        # formatDate(value, locale): "2026-12-25" → a long date in that language (Intl)
│   ├── storageQuota.js      # formatBytes(), freeBytes(), isSpaceLow() — warn under 1 GB left
│   ├── useSpaceWarning.js   # hook: sticky "low space" toast when < 1 GB is left
│   └── toast.js             # global toast queue: pushToast(), subscribeToToasts()
└── styles/
    ├── index.css            # imports all below, in order
    ├── tokens.css           # design tokens: the ONLY place for raw colors/sizes
    ├── fonts.css            # @font-face for the bundled fonts in src/fonts/
    ├── base.css, components.css, layout.css, document.css
    └── print.css            # all print rules
```

## Principles

### 1. One source of truth

- Project data lives in one `project` object. It changes **only** through `dispatch` (see `state/reducer.js`).
- Raw design values live **only** in `src/styles/tokens.css`. See `docs/TOKENS.md`.
- UI and document strings come **only** from `t(key)`. See `docs/I18N.md`.

### 2. Isolated layers

- `editor/*` (input) and `doc/*` (output) are separate React subtrees. Both read the same `project`.
- `doc/*` is a **pure function of `project`**: no dispatch, no side effects, no browser-only APIs during render. It must render the same way in the preview, in `renderToStaticMarkup` (export), and in print.
- Interactivity in `doc/*` (the carousel) must also work in the export, so it's duplicated in plain JS in `utils/exportScript.js`. It relies on: `[data-zoom-group]` (one per section, holds its own `.lightbox`), `.doc__zoom` (+ `data-title`, `data-caption`; DOM order = carousel order), `.lightbox`, `.lightbox__close`, `.lightbox__nav--prev/--next`, `.lightbox__img`, `.lightbox__count`, `.lightbox__title`, `.lightbox__caption`. The swipe threshold is one constant, `SWIPE_PX` from `Lightbox.jsx`, put into the script text when it is built. If you change them, update `exportScript.js` too.
- `components/*` is a UI kit: it doesn't import `state/`, `editor/`, or `doc/`. Pass data in through props (e.g. `Lightbox` gets `items` / `index`).
- Images in `doc/*` carry `data-ln-ref="<imageKey>"`: "Open HTML" finds each picture of an exported file by it. Keys come from `utils/imageKey.js` (pure, so `doc/*` may import it).

These layer rules are enforced by ESLint (`no-restricted-imports` in `eslint.config.js`). Each per-file exception there is a named config object whose name says why (e.g. `DOC_STAYS_PURE`, `COMPONENTS_ARE_A_UI_KIT`); the rule sets themselves live in `scripts/eslintRules.js`.

### 3. Side effects stay at the edges

- IndexedDB: only in `state/storage.js` and `state/idb.js`. localStorage: only UI settings — locale in `I18nProvider.jsx`, theme and font in `utils/appearance.js` (and the one-time legacy read in `storage.js`).
- File reading and image size: `utils/files.js`. Images are **never** compressed or converted.
- Notifications: `utils/toast.js` (a global queue, callable outside React).

## Data model

Defined in `state/model.js#emptyProject`:

```js
{
  version: 21,                                                         // SCHEMA_VERSION
  meta:     { showName, city, venue, date, runtime,                   // General tab; date = document date
              team: [{ id, role, name }], console, logo },            // team: columns from doc/teamColumns.js; console: Lighting; logo: dataURL | null
  times:    { installation, focus, staff: [{ id, role, qty }] },      // Lighting
  plots:    { base, show },                                           // dataURL | null
  photos:   [{ id, src, tag, caption, order, width, height }],       // width/height: pixels, for the mosaic
  fixtures: [{ id, unit, channel, circuit, name, qty, patch, mode,    // v21: Capture "Fixture report" columns + qty;
              optics, filters, gobos, accessories, groups,            // all text, order = state/fixtures.js#FIXTURE_FIELDS
              location, purpose, focus, note, weight, rating }],
  cues:     [{ id, num, name, info, cmd, fade, trigger }],            // trigger: "Go" | "Follow" | "Time <t>" | ...
  commentary: "",                                                      // markdown
  departments: { video, sound, rigging },                              // v2; shapes below
  departmentsOff: [],                                                  // v3; ids switched off in this show, never all four
}
```

The video part (v4; v18 made `equipment` text; v19 replaced `setup` with the shared `time` and `crew` like Sound and Rigging; v20 renamed `plot` to `plots` and added `gallery`; `emptyVideo()` in `model.js`; all text):

```js
video: {
  time:      "",                                                     // setup time; DepartmentSetup / DocDepartmentSetup
  crew:      [{ id, role, qty }],                                     // v19: same block as Lighting crew (CrewBlock / DocCrew)
  equipment: [{ id, device, qty, position, specs, power, notes }],    // v18: same block and columns as Sound (DepartmentEquipment / DocDepartmentEquipment)
  plots:     [{ id, src, caption }],                                  // v20 (was `plot`): images only, ImageListBlock / DocImageList
  gallery:   [{ id, src, caption }],                                  // v20: photo tiles (`grid`)
  content:   [{ id, file, format, length, output, notes }],          // metadata only, never the media file
  cues:      [{ id, num, lxCue, moment, shows, source, output, fadeIn, length, trigger, notes }],  // v6: columns from doc/videoColumns.js
  notes:     "",                                                      // v7: markdown (was setup.notes), always the last block
}
```

The sound part (v14, v15 added `equipment`, v16 `plots` and `gallery`, v17 `cues`; `emptySound()` in `model.js`; all text; microphones and monitors come with #34, #35):

```js
sound: {
  time:  "",                                                         // setup time; DepartmentSetup / DocDepartmentSetup
  crew:  [{ id, role, qty }],                                         // same block as Lighting crew (CrewBlock / DocCrew)
  equipment: [{ id, device, qty, position, specs, power, notes }],  // TableBlock / DocTable, columns from doc/equipmentColumns.js (qty: text)
  plots:   [{ id, src, caption }],                                    // images only; ImageListBlock / DocImageList
  gallery: [{ id, src, caption }],                                    // same blocks with `grid` (tiles)
  cues:    [{ id, num, moment, source, level, length }],              // TableBlock / DocTable, columns from doc/soundColumns.js; source = track name only
  notes: "",                                                         // markdown, always the last block
}
```

The rigging part (v8, v9 added `crew`, v10 `cues`, v11 `plots` and `gallery`; `emptyRigging()` in `model.js`; all text):

```js
rigging: {
  time:    "",                                                       // time to rig
  soffits: [{ id, name, height }],                                    // columns from doc/riggingColumns.js
  crew:    [{ id, role, qty }],                                       // same block as Lighting crew (CrewBlock / DocCrew)
  plots:   [{ id, src, caption }],                                    // images only; ImageListBlock / DocImageList
  gallery: [{ id, src, caption }],                                    // same blocks with `grid` (tiles)
  cues:    [{ id, num, when, what }],                                 // TableBlock / DocTable, columns from doc/riggingColumns.js
  notes:   "",                                                       // markdown, always the last block
}
```

Department lists and notes change through generic actions in `reducer.js`: `DEPT_ROW_ADD / UPDATE / DELETE / MOVE` with `{ department, list }` (a new row's fields come from `departments.js#newRow`) and `DEPT_NOTES` with `{ department, value }`.

The top-level fields above **are** the Lighting department, except the General ones in `meta` (show name, city, venue, date, runtime, team, logo); `DEPARTMENTS` in `model.js` lists all four in tab order. Schema history: v1 → v2 added `departments` (`departments.js#migrateDepartments`, called by `savedProject.js#migrateProject`: missing or broken → empty, unknown names dropped); v2 → v3 added `departmentsOff` (`state/departments.js#migrateDepartmentsOff`: not a list → `[]`, unknown names and repeats dropped, kept in tab order; all four off → `[]`); v3 → v4 gave the video part its shape (`departments.js#migrateVideo`: known fields only, as text, every row gets an `id`, broken rows and plot items without an image dropped); v4 → v5 added `video.setup.source` ; v6 → v7 moved `setup.notes` to `video.notes`; and v5 → v6 the cue columns `lxCue`, `output`, `fadeIn`, `notes` (the same `migrateVideo` fills new fields with ""); v7 → v8 gave the rigging part its shape (`departments.js#migrateRigging`, same rules); v8 → v9 added `rigging.crew`; v9 → v10 added `rigging.cues`; v10 → v11 added `rigging.plots` and `rigging.gallery` (items without an image dropped). v11 → v12 moved `times.runtime` to `meta.runtime` and added `meta.city` (`state/meta.js#migrateTimes` / `migrateMeta`). v12 → v13 replaced `meta.director` and `meta.ld` with the list `meta.team` (`state/meta.js`): a non-empty director, then LD, become the first rows, with the role phrase in the saved UI language (`readSavedLocale`). v13 → v14 gave the sound part its shape (`departments.js#migrateSound`: `time`, `crew`, `notes`, same rules as rigging; anything else dropped). v14 → v15 added `sound.equipment` (`migrateSound`, columns from `doc/equipmentColumns.js`). v15 → v16 added `sound.plots` and `sound.gallery` (`migrateSound`, items without an image dropped; listed in `state/departmentImages.js#DEPARTMENT_IMAGES`, so they are saved as Blobs and exported with `data-ln-ref`). v16 → v17 added `sound.cues` (`migrateSound`, columns from `doc/soundColumns.js`; the source is a track name, never the audio file). v17 → v18 made `video.equipment` text like Sound (`migrateVideo`: an old number `qty` becomes text, missing fields ""), shown by the shared equipment blocks. v18 → v19 made the video setup like the other departments (`departments.js#migrateVideo` / `fromOldSetup`): `setup.time` → `time`; the old crew text → one crew row (role = the text); the media server → the first equipment row; the source location → a "Source location: …" line at the end of the notes (phrase `video.notes.source` in the saved UI language). Nothing is lost; the migration is idempotent. v19 → v20 renamed `video.plot` to `video.plots` (old items first, then any `plots`) and added `video.gallery` (`migrateVideo`, items without an image dropped); both are in `DEPARTMENT_IMAGES`. v20 → v21 gave a fixture row the columns of the Capture "Fixture report" plus `qty` (`state/fixtures.js#migrateFixtures`): `type` → `name`, `info` → `note`, `qty` kept as text (missing → "1"), other fields "", unknown fields and broken rows dropped.

In memory, `src` / `plots.*` / `meta.logo` (and department image lists, `DEPARTMENT_IMAGES` in `state/departmentImages.js`: today `video`, `sound` and `rigging` `plots` + `gallery`) are always dataURLs. Only the **saved** JSON holds markers `"__blob:<key>"` instead (see below).

## Storage flow

Everything lives in **IndexedDB** (database `tld`, version 2: v1 had only `blobs`, v2 added `project`). Schema version of the project: `SCHEMA_VERSION`. When another tab (a newer app version) upgrades the database, this tab closes its connection (`versionchange`), and the next call opens it again; otherwise the other tab would wait forever.

| Store | Key | Value |
|---|---|---|
| `project` | `"current"` | project JSON; every image replaced by `"__blob:<key>"` |
| `blobs` | `photo:<photo.id>`, `plot:base`, `plot:show`, `logo`, `<department>.plots:<id>`, `<department>.gallery:<id>` (video, sound, rigging) | `{ id, blob, mime, bytes }` |

- **Save** (`storage.save`): runs from `ProjectProvider` on every `project` change (the first change after load is skipped). Saves are **queued and coalesced**: while one write runs, newer projects only replace the pending one, and only the latest gets written. One write = **one transaction over both stores** (all or nothing): the JSON, new/changed images, and deletes of removed images. An image is re-encoded only if its dataURL changed (compared with `===` against what was written). A value that is not a base64 dataURL stays in the JSON as is. Errors go to the handler from `storage.setErrorHandler` (toasts in `App.jsx`).
- **Load** (`storage.load`, async, runs **once**: React StrictMode calls effects twice in dev, and two parallel migrations would fight over what is written): read `project`, swap `__blob:` markers back to dataURLs (a lost photo becomes `""`, a lost plot or logo `null`), apply migrations and sanitization (`savedProject.js#migrateProject`: `state/meta.js` turns `programmer → director → team`, adds `logo` and `staff`; `normalizeList` drops empty items and fixes `photos` and `cues`; `migrateFixtures` does the same for `fixtures`), measure `width`/`height` of photos that don't have them yet (projects before v0.4), then delete blobs nothing refers to. It also calls `navigator.storage.persist()` so the browser doesn't evict the data.
- **Versions:** `isKnownVersion` accepts any schema from 1 up to `SCHEMA_VERSION`; `migrateProject` upgrades it and sets the current version. A newer or missing version counts as a load failure.
- **Load failure:** if the project can't be read (or has an unknown version), saving is **switched off** for the session and a toast asks for an HTML export. This way an empty project never overwrites the real one.
- **Legacy migration (≤ v0.3):** the project used to live in localStorage (`tld.project.v1` = `STORAGE_KEY`), with images moved to IDB as `"__idbRef:<id>"` only on overflow. If that key exists, `load` resolves the old markers, writes the new layout, **reads it back and compares**, and only then removes the key and the old blobs. If anything fails, the key stays and the migration runs again next time.
- **Low-space warning:** IndexedDB is plain files in the browser profile on disk; nothing is reserved. The browser only names a ceiling (quota, usually a share of the disk). `useSpaceWarning` asks `storage.estimate()` right away on open, then ~0.8 s after each change, and shows one sticky toast when quota − usage < 1 GB. It goes away by itself when space comes back, and warns again on the next drop. No meter in the UI: the ceiling scales with the disk, so a bar mostly confuses.

## Export flow

`exportDocument(project, { locale, font, theme })` in `utils/exportHtml.jsx`:

1. `renderExportHTML(project, { locale, font, theme, departments })` (options from Topbar = what the app shows; `departments` from the output dialog): `renderToStaticMarkup(<I18nProvider initialLocale={locale}><DocumentView/></I18nProvider>)` (`locale` defaults to `DEFAULT_LOCALE`). Unchosen departments are rendered as if switched off, but the embedded project data stays **complete** (their images stay inline in the JSON), so the file opens back as the whole project. Images are already dataURLs in memory, so they end up inline.
2. `renderProjectData(project, markup)` (`utils/projectFile.js`): the project itself as `<script type="application/json" id="light-note-project">{ app: "light-note", format: 1, project }</script>`. Every image the markup already shows (`data-ln-ref`) is replaced by `"__ref:<key>"`, so no picture is stored twice; an image the document didn't show stays inline. `<` is written as `\u003c`, so user text like `</script>` can't close the block.
3. Wrap in a full HTML page with the CSS from `globalThis.__INJECTED_CSS__` (snapshot taken in `main.jsx`), `<meta name="generator" content="Light Note">`, the data block and `EXPORT_RUNTIME_JS`.
4. Download as `<showName>.html`.

## Open an exported HTML

`Topbar.jsx` → menu Импорт → "Открыть HTML…" (hidden `<input type=file>`) or an `.html` dropped on the window (`useHtmlDrop`; drops on a `FileDrop` zone are already handled there).

1. `readProjectFromHTML(text)`: `DOMParser` builds a document **without running its scripts**, so a foreign file can't do anything. Read the data block; no block → `ProjectFileError("noData")` (old export or another site), bad JSON / not ours → `"broken"`, `format` or `project.version` newer than the app → `"newer"`.
2. Same repair as a load (`migrateProject` from `state/savedProject.js`), then `__ref:` → the `src` of `img[data-ln-ref]`. Only `data:image/…` is accepted; anything else (links, `javascript:`) becomes "missing". Photos without a size get measured.
3. Only after the file checks out: if the current project isn't empty (`isEmptyProject`), `ChoiceDialog` asks: download the current one first / continue without saving / cancel. Then `REPLACE` → autosave as usual.

Format versions: `FILE_FORMAT` is the wrapper, `SCHEMA_VERSION` the project. Change the project shape → bump `SCHEMA_VERSION` and add a migration in `migrateProject` (old files keep opening). An app older than the file refuses it with "newer" instead of guessing.

## Gallery and carousel

- **Mosaic** (`doc/DocGallery.jsx`, `.doc__mosaic` / `.doc__tile`): "justified rows". Each tile has `--ar` = width / height and `flex: var(--ar) 1 calc(var(--ar) * var(--gallery-row-h))`. Free space in a row is shared in proportion to `--ar`, so all tiles in a row get the same height and no photo is cropped. `.doc__mosaic::after` with a huge `flex-grow` keeps the last row from stretching. `max-width` is also proportional to `--ar` (× `--gallery-row-max`), so tiles of a row hit it together and a lonely photo in a row doesn't blow up. Photos without a size use 4:3.
- **Carousel** (`components/Lightbox.jsx`): `items` + `index` (or `null` = closed). The `<dialog>` markup is always rendered, also in the export, where `exportScript.js` drives it. Gallery and plots are separate groups, each with its own carousel.
- **Carousel CSS** (`document.css`): `.lightbox` sets `display` only on `[open]`, so a closed `<dialog>` stays hidden. `touch-action: pan-y pinch-zoom` leaves vertical scroll and pinch-zoom to the browser; the horizontal move is our swipe. `-webkit-user-drag: none` on the image stops a drag from stealing the swipe.

## grandMA2 import

`parseMA2(xmlText)` in `utils/ma2.js` reads a grandMA2 onPC sequence XML export (namespace `http://schemas.malighting.de/grandma2/xml/MA`):

| Field | Source in XML |
|---|---|
| `num` | `<Number number>` |
| `name`, `info` | text of the first `<Info>` in `<InfoItems>` (same text in both) |
| `cmd` | first non-empty `<macro_text>` in a `<CuePart>` |
| `fade` | `<CuePart basic_fade>` (first part) |
| `trigger` | `<Trigger type>`: `Follow`, `Time <data_f>`, other types as-is, default `Go` |

It also collects fixtures from `<CueData><Channel fixture_id attribute_name>`. Cues come back sorted by `num`.

Warnings are codes, not text: `{ code: "empty" | "invalidXml" | "noCues", detail? }`. The UI translates them with `tn("ma2.warn.<code>", detail)`.

## Print

All print rules live in `src/styles/print.css`. A4 portrait, 14mm margins. Sections follow each other (a page break only when one does not fit); headings stay with the content below them; table rows and gallery tiles are never split, and `thead` repeats on each page. Print is always light (theme rules live inside `@media screen`) and uses the chosen font. Printing only some departments: `OutputDialog` sets `<html data-print-off="video sound">` before `print()` and removes it on `afterprint`; `print.css` hides each `.doc__dept[data-dept]` named there (one rule per department).

## Theme

Five themes: **Графит** (default), **Полночь**, **Вольфрам** (dark), **Светлая**, **Бумага** (light), and two fonts: **Без засечек** (default, Arimo) / **С засечками** (Old Standard TT), chosen in the header menu (☰ → Тема / Шрифт). Only `tokens.css` knows colors and fonts: `:root` = light + sans; `:root[data-theme="…"]` blocks sit inside `@media screen`, so print stays light; the export gets the current `data-theme` (Topbar passes it), so it opens in the app theme; `:root[data-font="serif"]` sits outside, and the export gets the same `data-font`, so both follow the font. The dark themes share one base block (graphite), then each overrides its surfaces, text and accent. `utils/appearance.js` sets `<html data-theme data-font>` and saves a choice (`tld.theme.v1`, `tld.font.v1`) only when the user picks one; an old saved `"dark"` reads as graphite. A script in `index.html` `<head>` sets theme, font and `lang` before the first paint. Details and role tokens: `docs/TOKENS.md` → Themes.

## Language

Russian (default) and English, switched in the header menu (☰ → Язык / Language); the names are always written in their own language. Phrases live in `i18n/locales/<lang>.js`. The choice is saved (`tld.locale.v1`) only when the user picks one. `I18nProvider` sets `<html lang>` and the tab title. The export is rendered in the current language (`renderExportHTML(project, { locale, font, theme })`, called from `Topbar`), so a document made in English reads in English; opening it again works in either language. Dates from `<input type="date">` are shown with `utils/formatDate.js` (`Intl`, offline). Details: `docs/I18N.md`.

## Departments

The document is a show passport with four departments: **Lighting** (the top-level data), **Video**, **Sound**, **Rigging** (epic #14, decisions in #16).

- **Output:** Print (`globalThis.print()`) and Export (`exportDocument`) run straight from the menu, no dialog. What goes into the document is chosen by the department checkboxes (`departmentsOff`, see "On/off per project"): all on = the full passport; one on = a document for that department only.
- **Incomplete parts are hidden silently:** an empty block or an empty department doesn't appear in the document. No warnings.
- **Editor tabs** (`Editor` in `App.jsx`, `components/Tabs.jsx`): first the **General** tab (show information, #68: always on, open at start, not in the departments menu), then one tab per entry of `DEPARTMENTS`. Each editor comes from `DEPARTMENT_EDITORS` (General: `MetaSection`, `TeamSection`; Lighting: its sections; Video, Sound, Rigging: their blocks). The chosen tab is React state only: not project data, not saved.
- **On/off per project** (#45): the burger menu has a "Departments" part with a checkbox per department (`DEPT_TOGGLE` in `reducer.js`). Any department can be off, Lighting too, but at least one stays on: the last one on has a disabled checkbox and the reducer refuses to switch it off. An off department's tab is hidden (if it was open, the editor goes back to General) and it is left out of the output; its data is kept.
- Video, Sound and Rigging are built from a reusable table block and gallery block (#19).

## Recipe: add a new document section

1. **Data:** add the field to `state/model.js#emptyProject`. If old saved projects need it, bump `SCHEMA_VERSION` and add a migration in `migrateProject` (`state/savedProject.js`).
2. **Mutations:** add action types to `state/reducer.js`.
3. **Strings:** add keys to every file in `i18n/locales/` (`tests/i18n.test.jsx` fails if a language misses one).
4. **Editor:** create `editor/MySection.jsx` and add it to its department's editor in `App.jsx` (`GeneralEditor`, `LightingEditor`, ...; listed in `DEPARTMENT_EDITORS`).
5. **Document:** create `doc/DocMySection.jsx` (pure!) and add it to the right `<DocDepartment>` in `<DocumentView>` (a Lighting section: to `<DocLighting>`), so the switch and the heading cover it; if it holds data of its own, teach `departmentContent.js` about it.
6. **Check:** preview, print, and the exported HTML. Storage and export pick up the new data automatically, as long as it is in `project`.

## Recipe: add a language

See `docs/I18N.md`.

## Changelog

### v0.5.0 (2026-12-03)

- Departments: Lighting, Video, Sound, Rigging as tabs; each can be switched on or off per project (header menu). Video, Sound and Rigging: setup time, crew, equipment or soffit heights, plots, photos, cues, notes (text and images only)
- General tab (always on): title, city, venue, document date, running time, one logo, creative team
- Additional fixtures: a grid with the Capture "Fixture report" fields (main columns + details panel), "Import from Capture" (.htm report, replaces the list after a question), document table with only the filled columns and totals (units, weight, power)
- Document: a heading for each department with content; Print and Download ask which departments to include (a partial export still holds the whole project)
- Export opens in the app theme; plot captions above the plots; header menu with flyouts
- Fixed: Lighting switched off still showed its sections; the low-space warning ignored the language; sound gallery hint
- Strict lint and style checks for every file (no comments, ASCII, 80 chars), CI with coverage badge, issue-first PR rules
- Schema v21: older projects and exports migrate on open

### v0.4.0 (2026-10-20)

- Storage moved to IndexedDB only (project + images as Blobs), one-time migration from localStorage, no more adaptive compression
- Fixed: IndexedDB grew on every save after the first overflow
- Gallery is a mosaic (justified rows, no cropping); click opens a full-screen carousel (buttons, arrow keys, swipe, counter), also in the export; plots use the same carousel
- Images are stored as is: no compression, PNG stays PNG; photos store their pixel size
- Storage indicator removed (the three quota dots); instead a sticky toast warns when less than 1 GB is left
- Themes: Графит (default, dark), Полночь, Вольфрам, Светлая, Бумага; font: sans / serif. Whole app incl. preview follows; print stays white. Since #8 the export opens in the theme chosen at export time. All raw colors moved into tokens (role tokens like `--c-strong`, `--c-on-accent`)
- Header: one "Меню" with groups Импорт (new, open HTML) / Экспорт (download HTML, print) / Тема / Шрифт / Язык, text only; choices keep the menu open for live comparison
- English: full translation, switch in the menu (Russian stays the default); the export is written in the current language, the premiere date is formatted for it
- Fonts bundled offline: Arimo (text), Oswald (headings), Yeseva One (show title), Old Standard TT (serif text); the export and print follow the chosen font
- Text 10% bigger everywhere (app, export, print): one `--fs-scale` token in `tokens.css`
- Exported HTML can be opened and edited again: the project rides inside the file (images not duplicated); open from the header menu or drop an .html on the window; a dialog offers to download the current project before replacing it

### v0.3.0 (2026-08-15)

- Staff per role, times section, IndexedDB offload for binaries, image file names as tags, storage quota indicator
- grandMA2 XML parsing fixes, export gallery buttons fixed

### iter 5 (2026-08-12): move to Vite + offline

- Dropped the CDN completely (React, ReactDOM, and Babel Standalone are no longer loaded from the network)
- Vite 5 instead of a hand-written single-file HTML
- Structure `src/{components,editor,doc,i18n,state,utils,styles}`
- Design tokens moved to `src/styles/tokens.css`
- JSX compiled at build time
- Production bundle: ~79 KB gzip (JS) + 4.7 KB gzip (CSS) + 0.5 KB HTML

### iter 4 (2026-08-11)

- Mobile header, plots section with a divider, ReactDOMServer fix

### iter 1–3 (2026-08-11)

- Initial architecture, UI kit, localization, editor + document, export
- Photo compression, toaster, markdown parser
