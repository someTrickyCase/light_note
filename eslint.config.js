import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import unicorn from "eslint-plugin-unicorn";
import { localPlugin } from "./scripts/eslintLocal.js";
import {
	CLARITY,
	CORRECTNESS,
	PROJECT_RULES,
	REACT,
	RESTRICTED_SYNTAX,
	SAFETY,
	SMALL_FUNCTIONS_AND_FILES,
	UNICORN_FOR_THIS_PROJECT,
} from "./scripts/eslintRules.js";

const isWarn = (level) => level === "warn" || level === 1;

function strict(config) {
	const rules = Object.fromEntries(
		Object.entries(config.rules ?? {}).map(([name, value]) => {
			if (isWarn(value)) { return [name, "error"]; }
			if (Array.isArray(value) && isWarn(value[0])) {
				return [name, ["error", ...value.slice(1)]];
			}
			return [name, value];
		}),
	);
	return { ...config, rules };
}

const BROWSER_STORAGE_OWNERS = {
	files: [
		"src/state/storage.js",
		"src/state/idb.js",
		"src/i18n/I18nProvider.jsx",
		"src/utils/appearance.js",
	],
	rules: { "no-restricted-globals": "off" },
};

const DICTIONARY_IS_THE_ONLY_PLACE_FOR_TEXT = {
	files: ["src/i18n/dict.js", "src/i18n/locales/*.js"],
	rules: { "no-restricted-syntax": ["error", RESTRICTED_SYNTAX[0]] },
};

const DOC_STAYS_PURE = {
	files: ["src/doc/**"],
	rules: {
		"no-restricted-imports": [
			"error",
			{
				patterns: [
					{
						group: ["**/state/*", "**/editor/*"],
						message: "doc/* must stay pure: render only from the project prop.",
					},
					{
						group: ["**/utils/toast*", "**/utils/export*", "**/utils/use*"],
						message: "doc/* must not have side effects.",
					},
				],
			},
		],
	},
};

const COMPONENTS_ARE_A_UI_KIT = {
	files: ["src/components/**"],
	rules: {
		"no-restricted-imports": [
			"error",
			{
				patterns: [{
					group: ["**/state/*", "**/editor/*", "**/doc/*"],
					message: "components/* is a UI kit: pass data in through props.",
				}],
			},
		],
	},
};

const NODE_SCRIPTS_HAVE_NO_UI = {
	files: ["*.config.js", "scripts/**"],
	languageOptions: { globals: { ...globals.node } },
	rules: { "no-console": "off", "no-restricted-syntax": "off" },
};

const TESTS_REACH_WHERE_APP_CODE_MUST_NOT = {
	files: ["tests/**"],
	rules: {
		"no-restricted-globals": "off",
		"no-restricted-syntax": "off",
		"no-param-reassign": "off",
		"unicorn/no-this-outside-of-class": "off",
		"unicorn/no-await-expression-member": "off",
		"unicorn/consistent-function-scoping": "off",
		"unicorn/no-useless-undefined": "off",
		"require-atomic-updates": "off",
		"max-lines": "off",
	},
};

const NO_COMMENTS_ASCII_SHORT_LINES = {
	files: ["**/*.{js,jsx}"],
	plugins: { local: localPlugin },
	linterOptions: { noInlineConfig: true },
	rules: {
		"local/no-comments": "error",
		"local/ascii-only": "error",
		"local/max-len": "error",
	},
};

const LIGHTBOX_BACKDROP_CLICK_AND_SWIPE_ARE_POINTER_EXTRAS = {
	files: ["src/components/Lightbox.jsx"],
	rules: { "jsx-a11y/no-noninteractive-element-interactions": "off" },
};

const MA2_NAMESPACE_IS_NOT_A_URL = {
	files: ["src/utils/ma2.js"],
	rules: { "unicorn/prefer-https": "off" },
};

const HEAD_SCRIPT_IS_RUN_TO_TEST_IT = {
	files: ["tests/appearance.test.jsx"],
	rules: { "no-new-func": "off" },
};

const MARKDOWN_IS_ESCAPED_BEFORE_INJECTION = {
	files: ["src/doc/MarkdownText.jsx"],
	rules: { "react/no-danger": "off" },
};

const LOCALES_HOLD_ANY_TEXT = {
	files: ["src/i18n/locales/*.js"],
	rules: { "local/ascii-only": "off", "local/max-len": "off" },
};

export default [
	{ ignores: ["dist/**", "node_modules/**", "coverage/**"] },

	js.configs.recommended,
	strict(react.configs.flat.recommended),
	strict(react.configs.flat["jsx-runtime"]),
	strict(reactHooks.configs.flat.recommended),
	strict(jsxA11y.flatConfigs.strict),
	strict(unicorn.configs.recommended),

	{
		files: ["**/*.{js,jsx}"],
		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",
			globals: { ...globals.browser },
			parserOptions: { ecmaFeatures: { jsx: true } },
		},
		settings: { react: { version: "detect" } },
		linterOptions: { reportUnusedDisableDirectives: "error" },
		rules: {
			...CORRECTNESS,
			...SAFETY,
			...CLARITY,
			...SMALL_FUNCTIONS_AND_FILES,
			...REACT,
			...PROJECT_RULES,
			...UNICORN_FOR_THIS_PROJECT,
		},
	},

	BROWSER_STORAGE_OWNERS,
	DICTIONARY_IS_THE_ONLY_PLACE_FOR_TEXT,
	DOC_STAYS_PURE,
	COMPONENTS_ARE_A_UI_KIT,
	NODE_SCRIPTS_HAVE_NO_UI,
	TESTS_REACH_WHERE_APP_CODE_MUST_NOT,
	NO_COMMENTS_ASCII_SHORT_LINES,

	MA2_NAMESPACE_IS_NOT_A_URL,
	LIGHTBOX_BACKDROP_CLICK_AND_SWIPE_ARE_POINTER_EXTRAS,
	MARKDOWN_IS_ESCAPED_BEFORE_INJECTION,
	HEAD_SCRIPT_IS_RUN_TO_TEST_IT,

	LOCALES_HOLD_ANY_TEXT,
];
