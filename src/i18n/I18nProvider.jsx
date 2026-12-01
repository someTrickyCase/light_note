import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { makeTranslator } from "./translate.js";
import { SUPPORTED_LOCALES } from "./dict.js";

const STORAGE_KEY = "tld.locale.v1";
export const DEFAULT_LOCALE = SUPPORTED_LOCALES[0];

const I18nContext = createContext({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  ...makeTranslator(DEFAULT_LOCALE),
});

export function readSavedLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return SUPPORTED_LOCALES.includes(saved) ? saved : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

function trySaveChosenLocale(locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
    return true;
  } catch {
    return false;
  }
}

function showLocaleOnPage(locale) {
  document.documentElement.lang = locale;
  document.title = makeTranslator(locale).t("app.title");
}

export function I18nProvider({ children, initialLocale }) {
  const isExport = Boolean(initialLocale);
  const [locale, setLocale] = useState(
    () => initialLocale || readSavedLocale(),
  );

  useEffect(() => {
    if (!isExport) { showLocaleOnPage(locale); }
  }, [locale, isExport]);

  const value = useMemo(() => {
    const choose = (next) => {
      trySaveChosenLocale(next);
      setLocale(next);
    };
    return { locale, setLocale: choose, ...makeTranslator(locale) };
  }, [locale]);
  return (
    <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
  );
}

export const useT = () => useContext(I18nContext);
