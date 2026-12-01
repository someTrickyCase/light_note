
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
	...COMPONENTS_AND_SHELL,
	...EDITOR,
	...STYLES,
	...TESTS_STORAGE_AND_HELPERS,
	...TESTS_TOPBAR_TABS_FILES,
	...TESTS_GALLERY_AND_EXPORT,
	...TESTS,
	...CONFIGS_AND_SCRIPTS,
];
