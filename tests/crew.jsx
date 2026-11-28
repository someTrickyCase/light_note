import { userEvent } from "@vitest/browser/context";
import { DICT } from "../src/i18n/dict.js";
import { run, settle } from "./react.jsx";

const ru = DICT.ru;

async function addRow(editor, role, qty) {
	await run(() => [...editor.querySelectorAll("button")]
		.find((button) => button.textContent.includes(ru["staff.add"]))
		.click());
	const inputs = (placeholder) => [...editor.querySelectorAll("input")]
		.filter((element) => element.placeholder === placeholder);
	await userEvent.fill(inputs(ru["staff.role.ph"]).at(-1), role);
	await userEvent.fill(inputs(ru["staff.qty.ph"]).at(-1), qty);
}

export async function addCrew(editor, [row, ...rest]) {
	if (!row) {
		await settle(50);
		return;
	}
	await addRow(editor, ...row);
	await addCrew(editor, rest);
}

export const cellsOf = (section) =>
	[...section.querySelectorAll("td")].map((cell) => cell.textContent);
