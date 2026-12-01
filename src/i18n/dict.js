import { en } from "./locales/en.js";
import { ru } from "./locales/ru.js";

export const SUPPORTED_LOCALES = ["ru", "en"];

const RUSSIAN_WRITTEN_IN_RUSSIAN = String.fromCodePoint(
	0x4_20, 0x4_43, 0x4_41, 0x4_41, 0x4_3A, 0x4_38, 0x4_39,
);

export const LOCALE_NAMES = { ru: RUSSIAN_WRITTEN_IN_RUSSIAN, en: "English" };

export const DICT = { ru, en };
