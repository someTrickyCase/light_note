import { useState } from "react";

export const THEMES = ["graphite", "midnight", "tungsten", "light", "paper"];
export const FONTS = ["sans", "serif"];

export const PREFERENCES = {
	theme: {
		key: "tld.theme.v1",
		values: THEMES,
		fallback: "graphite",
		attribute: "theme",
	},
	font: {
		key: "tld.font.v1",
		values: FONTS,
		fallback: "sans",
		attribute: "font",
	},
};

const RENAMED = { dark: "graphite" };

export function readSaved(kind) {
	const { key, values, fallback } = PREFERENCES[kind];
	try {
		const saved = localStorage.getItem(key);
		const value = RENAMED[saved] ?? saved;
		return values.includes(value) ? value : fallback;
	} catch {
		return fallback;
	}
}

export function apply(kind, value) {
	document.documentElement.dataset[PREFERENCES[kind].attribute] = value;
}

function saveIfPossible(kind, value) {
	try {
		localStorage.setItem(PREFERENCES[kind].key, value);
		return true;
	} catch {
		return false;
	}
}

export function applySaved() {
	for (const kind of Object.keys(PREFERENCES)) {
		apply(kind, readSaved(kind));
	}
}

function choose(kind, value) {
	apply(kind, value);
	saveIfPossible(kind, value);
}

export function useAppearance() {
	const [theme, setTheme] = useState(() => readSaved("theme"));
	const [font, setFont] = useState(() => readSaved("font"));
	return {
		theme,
		font,
		setTheme: (value) => {
			choose("theme", value);
			setTheme(value);
		},
		setFont: (value) => {
			choose("font", value);
			setFont(value);
		},
	};
}
