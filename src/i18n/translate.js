import { DICT } from "./dict.js";

const FALLBACK_LOCALE = "ru";

const phraseOrUntranslatedKey = (dict, key) => dict[key] ?? key;

export function makeTranslator(locale) {
	const dict = DICT[locale] || DICT[FALLBACK_LOCALE];
	const t = (key) => phraseOrUntranslatedKey(dict, key);
	const tn = (key, ...arguments_) => {
		const value = t(key);
		return typeof value === "function" ? value(...arguments_) : value;
	};
	return { t, tn };
}
