const STATE_STORAGE = [
	"src/state/storage.js",
];

const STATE = [
	"src/state/ProjectProvider.jsx",
	"src/state/idb.js",
	"src/state/model.js",
	"src/state/reducer.js",
];

const UTILS_MA2_AND_PROJECT_FILE = [
	"src/utils/imageKey.js",
	"src/utils/ma2.js",
	"src/utils/projectFile.js",
];

const UTILS_EXPORT_AND_APPEARANCE = [
	"src/utils/appearance.js",
	"src/utils/exportHtml.jsx",
	"src/utils/exportScript.js",
	"src/utils/files.js",
	"src/utils/formatDate.js",
];

const UTILS = [
	"src/utils/storageQuota.js",
	"src/utils/toast.js",
	"src/utils/useHtmlDrop.js",
	"src/utils/useSpaceWarning.js",
];

const COMPONENTS_AND_SHELL = [
	"src/App.jsx",
	"src/Topbar.jsx",
	"src/components/Button.jsx",
	"src/components/Chip.jsx",
	"src/components/ChoiceDialog.jsx",
	"src/components/ConfirmButton.jsx",
	"src/components/EmptyState.jsx",
	"src/components/Field.jsx",
	"src/components/FileDrop.jsx",
	"src/components/GrowTextarea.jsx",
	"src/components/Lightbox.jsx",
	"src/components/Menu.jsx",
	"src/components/Tabs.jsx",
	"src/components/Toast.jsx",
	"src/components/Toaster.jsx",
	"src/components/cn.js",
	"src/main.jsx",
];

const EDITOR = [
	"src/editor/CommentarySection.jsx",
	"src/editor/CuesSection.jsx",
	"src/editor/FixturesSection.jsx",
	"src/editor/GallerySection.jsx",
	"src/editor/MetaSection.jsx",
	"src/editor/PlotsSection.jsx",
];

const DOC_AND_I18N = [
	"src/doc/DocCommentary.jsx",
	"src/doc/DocCues.jsx",
	"src/doc/DocFixtures.jsx",
	"src/doc/DocFooter.jsx",
	"src/doc/DocGallery.jsx",
	"src/doc/DocHeader.jsx",
	"src/doc/DocPlots.jsx",
	"src/doc/DocTimes.jsx",
	"src/doc/ZoomImage.jsx",
	"src/doc/markdown.js",
	"src/i18n/I18nProvider.jsx",
	"src/i18n/dict.js",
	"src/i18n/locales/en.js",
	"src/i18n/locales/ru.js",
	"src/i18n/translate.js",
];

const STYLES = [
	"src/styles/base.css",
	"src/styles/components.css",
	"src/styles/document.css",
	"src/styles/fonts.css",
	"src/styles/layout.css",
	"src/styles/print.css",
	"src/styles/tokens.css",
];

const TESTS_STORAGE_AND_HELPERS = [
	"tests/helpers.js",
	"tests/idb.test.js",
	"tests/quota.test.jsx",
	"tests/react.jsx",
	"tests/storage.test.js",
];

const TESTS_TOPBAR_TABS_FILES = [
	"tests/files.test.jsx",
	"tests/tabs.test.jsx",
	"tests/topbar.test.jsx",
];

const TESTS_GALLERY_AND_EXPORT = [
	"tests/export.test.jsx",
	"tests/gallery.test.jsx",
];

const TESTS = [
	"tests/appearance.test.jsx",
	"tests/i18n.test.jsx",
	"tests/model.test.js",
	"tests/projectFile.test.jsx",
];

const CONFIGS_AND_SCRIPTS = [
	"eslint.config.js",
	"index.html",
	"scripts/postbuild.js",
	"vite.config.js",
	"vitest.config.js",
];

export const LEGACY = [
	...STATE_STORAGE,
	...STATE,
	...UTILS_MA2_AND_PROJECT_FILE,
	...UTILS_EXPORT_AND_APPEARANCE,
	...UTILS,
	...COMPONENTS_AND_SHELL,
	...EDITOR,
	...DOC_AND_I18N,
	...STYLES,
	...TESTS_STORAGE_AND_HELPERS,
	...TESTS_TOPBAR_TABS_FILES,
	...TESTS_GALLERY_AND_EXPORT,
	...TESTS,
	...CONFIGS_AND_SCRIPTS,
];
