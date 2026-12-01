// =====================================================================
// ESLINT · СТРОГИЙ КОНФИГ
// =====================================================================
// Философия: всё, что включено, — error. Warning'и игнорируют и люди,
// и агенты, поэтому их здесь нет (см. strict() ниже).
//
// Сверх общих правил здесь закодированы правила проекта
// (см. CLAUDE.md и docs/ARCHITECTURE.md): чистота doc/*, токены в
// inline-стилях, строки только через t(), доступ к storage только в state/.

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
import { LEGACY } from "./scripts/styleLegacy.js";

// Переводит все "warn" из готовых пресетов в "error".
function strict(config) {
	const rules = Object.fromEntries(
		Object.entries(config.rules ?? {}).map(([name, value]) => {
			if (value === "warn" || value === 1) {return [name, "error"];}
			if (Array.isArray(value) && (value[0] === "warn" || value[0] === 1)) {
				return [name, ["error", ...value.slice(1)]];
			}
			return [name, value];
		}),
	);
	return { ...config, rules };
}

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

	// state/, I18nProvider и appearance.js владеют хранилищами браузера
	{
		files: ["src/state/storage.js", "src/state/idb.js", "src/i18n/I18nProvider.jsx", "src/utils/appearance.js"],
		rules: { "no-restricted-globals": "off" },
	},

	// словарь (фразы — по файлу на язык) — единственное место для текста
	{
		files: ["src/i18n/dict.js", "src/i18n/locales/*.js"],
		rules: { "no-restricted-syntax": ["error", RESTRICTED_SYNTAX[0]] },
	},

	// doc/* — чистая функция от project: рендерится в preview, export и print
	{
		files: ["src/doc/**"],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					patterns: [
						{ group: ["**/state/*", "**/editor/*"], message: "doc/* must stay pure: render only from the project prop." },
						{ group: ["**/utils/toast*", "**/utils/export*", "**/utils/use*"], message: "doc/* must not have side effects." },
					],
				},
			],
		},
	},

	// components/* — UI-кит без знания о проекте
	{
		files: ["src/components/**"],
		rules: {
			"no-restricted-imports": [
				"error",
				{ patterns: [{ group: ["**/state/*", "**/editor/*", "**/doc/*"], message: "components/* is a UI kit: pass data in through props." }] },
			],
		},
	},

	// Node-скрипты и конфиги
	{
		files: ["*.config.js", "scripts/**"],
		languageOptions: { globals: { ...globals.node } },
		rules: { "no-console": "off", "no-restricted-syntax": "off" }, // правила про UI-текст и стили — только для src/
	},

	// Тесты (Vitest в браузере): они намеренно лезут туда, куда коду приложения нельзя
	{
		files: ["tests/**"],
		rules: {
			"no-restricted-globals": "off", // готовят localStorage/IndexedDB старых версий
			"no-restricted-syntax": "off", // ожидаемые строки на русском — данные теста, не UI
			"no-param-reassign": "off", // patch() подменяет методы браузерных прототипов
			"unicorn/no-this-outside-of-class": "off", // подмены IDBObjectStore.prototype.* используют this
			"unicorn/no-await-expression-member": "off", // (await dumpDB()).blobs читается проще в проверках
			"unicorn/consistent-function-scoping": "off", // помощники рядом с тестами, которые их используют
			"unicorn/no-useless-undefined": "off", // undefined здесь — проверяемое значение
			"require-atomic-updates": "off", // возврат подмены прототипа после await — так и задумано
			"max-lines": "off",
		},
	},

	{
		files: ["**/*.{js,jsx}"],
		ignores: LEGACY,
		plugins: { local: localPlugin },
		linterOptions: { noInlineConfig: true },
		rules: {
			"local/no-comments": "error",
			"local/ascii-only": "error",
			"local/max-len": "error",
		},
	},

	MA2_NAMESPACE_IS_NOT_A_URL,
	LIGHTBOX_BACKDROP_CLICK_AND_SWIPE_ARE_POINTER_EXTRAS,
	MARKDOWN_IS_ESCAPED_BEFORE_INJECTION,
	HEAD_SCRIPT_IS_RUN_TO_TEST_IT,

	{
		files: ["src/i18n/locales/*.js"],
		rules: { "local/ascii-only": "off", "local/max-len": "off" },
	},
];
