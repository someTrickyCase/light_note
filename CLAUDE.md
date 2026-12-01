# Light Note

Offline browser editor for theatre lighting show documentation (React 18 + Vite 5, plain CSS, no backend).
The built app and the exported document must work from `file://` with **no network**.

## Commands

```bash
npm run dev       # dev server, http://localhost:5173
npm run build     # production build → dist/ (runs scripts/postbuild.js after)
npm run preview   # serve dist/
npm run lint      # strict ESLint (eslint.config.js) + scripts/checkStyle.js for CSS/HTML
npm test          # Vitest in a real headless browser (Brave/Chromium via Playwright)
npm run test:coverage  # same + coverage; thresholds 95% (vitest.config.js)
```

## Hard rules

- **Offline / `file://`:** no CDN, no runtime fetches; fonts only as bundled files in `src/fonts/` (inlined by the build). Keep the IIFE output and CSS inlining in `vite.config.js` (ES modules break on `file://`).
- **Media rule:** the app is a document, not a media store. A project (and so an exported HTML) holds only text and images. Never embed video, audio, PDF or other files; lists of such things keep metadata only (file name, format, length).
- **State:** change `project` only through `dispatch` → `src/state/reducer.js`.
- **Styles:** raw colors, fonts, and spacing only in `src/styles/tokens.css`; everywhere else use `var(--token)`, including inline `style={{}}`. Pick tokens by **role** (`--c-strong`, `--c-on-accent`, …), so every theme works (`:root[data-theme="…"]` blocks in `tokens.css`, inside `@media screen`). A new color = a light value in `:root` **and** a value in the dark base block (plus any theme that overrides that role). Print must stay light; the export opens in the theme the app shows at export time (`data-theme` on its `<html>`). Both follow the chosen font; `tests/appearance.test.jsx` checks contrast in every theme.
- **Strings:** all UI and document text through `t()` / `tn()`; phrases in `src/i18n/locales/<lang>.js` (ru = default, en); department phrases in `<lang>.departments.js`. Every key in every language. No hardcoded text in JSX.
- **`src/doc/*` stays pure:** it renders in the preview, in the export (`renderToStaticMarkup`), and in print. No dispatch or side effects there.
- **Carousel markup** (`components/Lightbox.jsx`, `doc/ZoomImage.jsx`, `data-zoom-group`) is mirrored by vanilla JS in `src/utils/exportScript.js`. Change both together; `tests/export.test.jsx` drives the export copy.
- **Exported HTML is also a project file** (`utils/projectFile.js`): keep `data-ln-ref` on document images (keys from `utils/imageKey.js`). Changing the project shape → bump `SCHEMA_VERSION` + migration, so old exports keep opening; `tests/projectFile.test.jsx` checks the round trip.
- **Storage:** IndexedDB only, touched only by `src/state/storage.js` / `idb.js` (localStorage holds just UI settings: locale in `I18nProvider`, theme and font in `utils/appearance.js`). Changing the saved shape requires a migration in `migrateProject` (`src/state/savedProject.js`, used by `storage.js` and `projectFile.js`).

## Before saying "done"

1. `npm run lint`, `npm run test:coverage` and `npm run build` pass. Never use `eslint-disable` (the lint ignores it, and `local/no-comments` reports it as an error): rewrite the code, or turn the rule off for that file in `eslint.config.js`.
2. For UI changes: check the preview, print, and an exported HTML opened from `file://`.
3. Docs in `docs/` still match the code. Update them in the same commit.
4. Tests live in `tests/` and run in a **real browser** (never linkedom/jsdom). What is covered: the list in `vitest.config.js` → `coverage.include`. When you add tests for a new module, add it there. For refactors of untested code, compare old vs new behavior on the same inputs.

## Lint gotchas

- `eslint --fix` is not always safe: `unicorn/prefer-https` rewrote the MA2 XML namespace URI (broke import; now the rule is off for `src/utils/ma2.js` via `MA2_NAMESPACE_IS_NOT_A_URL` in `eslint.config.js`). Review autofix diffs. (`prefer-arrow-callback` once turned named `forwardRef(function X…)` into arrows; fixed by `allowNamedFunctions: true` in `scripts/eslintRules.js`.)
- Effects that return a cleanup only sometimes trip `consistent-return`. Always return a cleanup instead.

## Git

Trunk-based: branch from `main` as `features/<name>`, `hotfix/<name>`, etc. (kebab-case), PR to `main`, squash-merge.
Commits follow Conventional Commits: `feat(cues): ...`. Scopes and full rules are in `README.md` → "Git workflow".

## PR pipeline

1. **No PR without an issue.** Every PR solves one issue and says `Closes #N` in its description. No issue yet? Open one first (forms in `.github/ISSUE_TEMPLATE/`).
2. **PRs as small as possible: at most 400 changed lines** (`package-lock.json`, `vendor/`, `dist/` not counted). If an issue is bigger, first split it into sub-issues, then solve each with its own small PR. Data-model work goes first (schema + migration), then editor, then document.
3. **Outside PRs that solve no issue are not merged.** Thank the author, turn the good ideas into issues (link the PR), comment with the links, close the PR.
4. **No new `.md` files in the repo.** Project docs live only in `CLAUDE.md`, `README.md` and the existing `docs/*.md`.

Enforced by GitHub:

- `.github/workflows/pr-rules.yml` (check `pr-rules`): fails without a linked issue or over 400 lines. The `size-exception` label (maintainer only) skips the size check; use it rarely, e.g. for generated files.
- `.github/workflows/ci.yml` (check `ci`): lint, tests with coverage, build.
- Ruleset on `main`: PR required, both checks required, linear history, no force-push or deletion. Squash-merge only; merged branches are deleted automatically.

## Docs

- `docs/ARCHITECTURE.md`: code map, data model, storage/export flows, MA2 import, recipe to add a section
- `docs/TOKENS.md`: design tokens
- `docs/I18N.md`: dictionary and how to add a language
- `docs/KNOWN_ISSUES.md`: known bugs and backlog. Check it before fixing "new" bugs; update it when you fix or find one

## Code style (enforced)

- **No comments** (a license note at the top is the only exception), **ASCII only** (build other characters from code points; the locale dictionaries `src/i18n/locales/*.js` may hold any text), **lines of 80 characters or fewer** (a tab counts as one).
- Checked by the `local/*` rules in `eslint.config.js` (`scripts/eslintLocal.js`) and, for CSS and `index.html`, by `scripts/checkStyle.js`; both run in `npm run lint`. Inline `eslint-disable` does nothing in checked files.
- Every file is checked; there is no exception list (epic #54 removed it). A rule that truly cannot fit one file is turned off for that file only, by a named config object in `eslint.config.js` whose name says why (e.g. `MARKDOWN_IS_ESCAPED_BEFORE_INJECTION`).
- `eslint.config.js` says which rules apply to which files; the rule sets themselves (`CORRECTNESS`, `SAFETY`, `PROJECT_RULES`, ...) live in `scripts/eslintRules.js`.
- Docs are in English.
