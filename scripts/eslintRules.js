const STYLE_PROPERTY = "JSXAttribute[name.name='style'] Property";
const RAW_STYLE_NUMBER = "Literal[raw=/^-?[1-9]/]";
const RAW_STYLE_UNIT_OR_COLOR =
	String.raw`Literal[value=/\d(px|rem|em)\b|#[0-9a-f]{3,8}\b|rgba?\(/i]`;
const RAW_STYLE_VALUE = [
	`${STYLE_PROPERTY} > ${RAW_STYLE_NUMBER}`,
	`${STYLE_PROPERTY} > ${RAW_STYLE_UNIT_OR_COLOR}`,
].join(", ");

const CYRILLIC = String.raw`/[\u0430-\u044F\u0451]/i`;
const CYRILLIC_LITERAL = [
	`Literal[value=${CYRILLIC}]:not([regex])`,
	`TemplateElement[value.raw=${CYRILLIC}]`,
].join(", ");

export const RESTRICTED_SYNTAX = [
	{
		selector: RAW_STYLE_VALUE,
		message:
			"Raw value in style={{}}: use var(--token) from src/styles/tokens.css.",
	},
	{
		selector: CYRILLIC_LITERAL,
		message:
			"Hardcoded UI text: add a key to src/i18n/locales/*.js and use t().",
	},
];

const ALLOWED_JSX_GLYPHS = [
	0xB7, 0x20_14, 0xAB, 0xBB, 0xD7, 0x22_12,
	0x27_15, 0x21_91, 0x21_93, 0x20_39, 0x20_3A, 0x25_CF, 0x20_22, 0x21_97,
	0x20_1D, 0x1_F5_A8,
].map((codePoint) => String.fromCodePoint(codePoint));

const ALLOWED_JSX_STRINGS = ["/", "+", "#", ":", ...ALLOWED_JSX_GLYPHS];

export const CORRECTNESS = {
	"array-callback-return": "error",
	"consistent-return": "error",
	"default-case-last": "error",
	eqeqeq: ["error", "always"],
	"no-await-in-loop": "error",
	"no-constructor-return": "error",
	"no-promise-executor-return": "error",
	"no-self-compare": "error",
	"no-template-curly-in-string": "error",
	"no-unmodified-loop-condition": "error",
	"no-unreachable-loop": "error",
	"no-use-before-define": ["error", { functions: false }],
	"require-atomic-updates": "error",
	"no-unused-vars": ["error", {
		args: "after-used", caughtErrors: "all", ignoreRestSiblings: false,
	}],
};

export const SAFETY = {
	"no-alert": "error",
	"no-console": ["error", { allow: ["warn", "error"] }],
	"no-eval": "error",
	"no-implied-eval": "error",
	"no-new-func": "error",
	"no-param-reassign": ["error", { props: true }],
	"no-return-assign": ["error", "always"],
	"no-script-url": "error",
	"no-throw-literal": "error",
	"prefer-promise-reject-errors": "error",
	radix: "error",
};

export const CLARITY = {
	curly: ["error", "all"],
	"dot-notation": "error",
	"no-else-return": ["error", { allowElseIf: false }],
	"no-implicit-coercion": "error",
	"no-lonely-if": "error",
	"no-shadow": ["error", { builtinGlobals: false, hoist: "all" }],
	"no-unneeded-ternary": "error",
	"no-useless-concat": "error",
	"no-useless-return": "error",
	"no-var": "error",
	"object-shorthand": "error",
	"prefer-arrow-callback": ["error", { allowNamedFunctions: true }],
	"prefer-const": "error",
	"prefer-template": "error",
	yoda: "error",
};

export const SMALL_FUNCTIONS_AND_FILES = {
	complexity: ["error", 12],
	"max-depth": ["error", 3],
	"max-lines": ["error", {
		max: 250, skipBlankLines: true, skipComments: true,
	}],
	"max-nested-callbacks": ["error", 3],
	"max-params": ["error", 4],
};

export const REACT = {
	"react/prop-types": "off",
	"react/button-has-type": "error",
	"react/hook-use-state": "error",
	"react/jsx-boolean-value": ["error", "never"],
	"react/jsx-curly-brace-presence": ["error", {
		props: "never", children: "never",
	}],
	"react/jsx-fragments": ["error", "syntax"],
	"react/jsx-key": ["error", {
		checkFragmentShorthand: true, warnOnDuplicates: true,
	}],
	"react/jsx-no-constructed-context-values": "error",
	"react/jsx-no-leaked-render": "error",
	"react/jsx-no-script-url": "error",
	"react/jsx-no-useless-fragment": "error",
	"react/jsx-pascal-case": "error",
	"react/no-array-index-key": "error",
	"react/no-danger": "error",
	"react/no-unstable-nested-components": "error",
	"react/self-closing-comp": "error",
	"react/void-dom-elements-no-children": "error",
};

export const PROJECT_RULES = {
	"react/jsx-no-literals": ["error", {
		noStrings: true,
		ignoreProps: true,
		allowedStrings: ALLOWED_JSX_STRINGS,
	}],
	"no-restricted-syntax": ["error", ...RESTRICTED_SYNTAX],
	"no-restricted-globals": [
		"error",
		{
			name: "localStorage",
			message: "Only src/state/storage.js may touch localStorage.",
		},
		{
			name: "indexedDB",
			message: "Only src/state/idb.js may touch IndexedDB.",
		},
	],
};

export const UNICORN_FOR_THIS_PROJECT = {
	"unicorn/no-null": "off",
	"unicorn/filename-case": ["error", {
		cases: { camelCase: true, pascalCase: true },
	}],
	"unicorn/prevent-abbreviations": [
		"error",
		{
			allowList: {
				t: true, tn: true, props: true, ref: true, Ref: true, ctx: true,
			},
			ignore: [/^Doc/],
		},
	],
};
