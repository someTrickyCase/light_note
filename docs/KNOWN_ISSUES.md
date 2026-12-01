# Known issues and backlog

Found during the lint cleanup (2026-10-19) but not fixed yet: each one changes behavior and deserves its own commit.
Ordered by priority.

## Bugs

### 1. Hundreds of heavy photos: memory and export hit hard limits (high)

Without compression, artists will load many big photos (a 24 MP JPEG ≈ 10 MB). Storage (IndexedDB, quota ≈ a share of the free disk) is fine with that, but two other limits are not:

- **Memory:** every image lives in React state as a base64 **string** (+33%). 300 × 10 MB ≈ 4 GB of strings → the tab may crash.
- **Export:** `renderExportHTML` builds the whole HTML as **one string**. V8 strings are capped at ~512 MB (2^29 chars), so a big gallery can't be exported at all.
- **Open HTML:** `file.text()` + `DOMParser` hold the whole file as a string and a parsed document at once: same ~512 MB cap, and ~2–3× the file size in memory while opening.

Fix idea: keep images as `Blob`s in memory and show them via `URL.createObjectURL` (no base64 copies); build the export as a `Blob` from parts (HTML chunks + each image's base64 written separately), never one string. Needs a measured test with a real set of heavy photos.

### 2. Exports made before v0.4 can't be opened (by design)

They have no data block, so "Открыть HTML…" says so instead of guessing the project back from the visible page (that would be lossy). Re-create them once, then export again.

### 3. MA2: `<Number/>` without the `number` attribute becomes cue 0 (low)

`src/utils/ma2.js#readCueNumber`: `Number(null) === 0`. Kept as is on purpose (the old behavior). Probably it should be skipped like a non-numeric number.

### 4. Markdown: `_` inside link URLs breaks the link (low)

`src/doc/markdown.js#mdInline`: italic (`_x_`) runs before links, so `[a](https://x.com/a_b_c)` gets `<em>` inside the URL. Not a security problem (everything is escaped), just a broken link. Bold/italic also apply inside `` `code` ``.

### 5. Lighting switched off still shows its sections in the document (medium)

`doc/DocumentView.jsx`: Video and Rigging sections check `departmentsOff`, but the Lighting ones (`DocTimes`, `DocStaff`, `DocPlots`, `DocGallery`, `DocFixtures`, `DocCues`, `DocCommentary`) and the lighting designer in `DocHeader` don't. Found while adding the General tab (#69); the General header itself is always shown on purpose.

### 6. Video `plot` images are not in `DEPARTMENT_IMAGES` (must fix with #29)

`state/departmentImages.js` lists the image lists that are saved as Blobs and exported with `data-ln-ref`: today `sound` and `rigging` (`plots`, `gallery`). `video.plot` is in the model but not in that list. Harmless now (no Video plot UI yet), but when #29 adds the UI, add `video: ["plot"]` there, or the pictures stay as dataURLs inside the project JSON. Found while adding Sound plots (#37).

## Cleanup

- **Stylelint** for CSS, to *enforce* "raw colors only in `tokens.css`". Today the rule holds (all raw colors moved to tokens with the dark theme), but nothing checks it.
- **Light-theme contrast (needs a design decision):** white text on the lilac accent (primary buttons, e.g. "Скачать текущий и продолжить" in the replace dialog) is 2.5:1, lilac text on white (photo tags, document eyebrow, the selected choice in the menu; also in the export) is below 3:1. WCAG wants 4.5 / 3. Fix = dark text on the accent and/or a darker accent for text. Pinned in `tests/appearance.test.jsx` → `KNOWN_WEAK`. The other four themes pass.
- `--sh-accent` and `--c-accent-t` in `tokens.css` are still based on the **old orange** accent; the accent is purple now.
- No favicon: the browser logs a harmless `favicon.ico` 404. Fix: `<link rel="icon" href="data:,">` in `index.html`.
- `Chip` component is not used anywhere.
- `DocFixtures` turns `"Всего: N шт."` into `"Всего · N шт."` with a regex on the translated string. Better: a separate dictionary key.

## Testing

- **React `act(...)` warnings in the test output.** UI tests that type with `userEvent.fill` and then click (crew rows in `tests/crew.jsx`, Sound, Rigging, Video) print "An update ... was not wrapped in act(...)" to stderr. Tests pass; it is noise. Fix: wrap those steps in `run()` / `settle()` from `tests/react.jsx` the same way everywhere. Noticed during #81.

Vitest in a real browser (`npm test`, see README → Tests). 188 tests, ~100% lines / ~99% branches on the covered modules:
storage (`state/storage.js`, `state/idb.js`, `utils/storageQuota.js`, `utils/useSpaceWarning.js`), gallery and carousel (`doc/DocGallery.jsx`, `doc/DocPlots.jsx`, `doc/ZoomImage.jsx`, `components/Lightbox.jsx`, including the mosaic layout with the real CSS), export (`utils/exportHtml.jsx` + the vanilla runtime in an iframe), upload (`components/FileDrop.jsx`, `utils/files.js`), open HTML (`utils/projectFile.js`, `utils/imageKey.js`, `utils/useHtmlDrop.js`, `Topbar.jsx`, `components/Menu.jsx`, `components/ChoiceDialog.jsx`), appearance (`utils/appearance.js`, the `index.html` head script, theme and font rules inside `@media screen`, export stays white and sans, WCAG contrast of token pairs in every theme, bundled fonts load), languages (`i18n/*`, `utils/formatDate.js`, `doc/DocHeader.jsx`: every key in every language, no Russian left in English, the whole app switches, export in the current language).

Not covered yet (next candidates, in order):

- `parseMA2`: needs a **real grandMA2 XML export** in `tests/fixtures/`
- `projectReducer`, `renderMarkdown`: the old throwaway characterization cases (60/60 and 14/14) should become real tests
- editor sections (`src/editor/*`) and the rest of `src/doc/*`

⚠️ Lesson learned: `parseMA2` must be tested with a **real** DOM. linkedom ignores XML namespaces, so it missed a bug that broke import completely (an autofix changed the namespace URI to `https`).
