import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach } from "vitest";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const mounted = [];

export function render(element, { width } = {}) {
	const container = document.createElement("div");
	if (width) { container.style.width = `${width}px`; }
	document.body.append(container);
	const root = createRoot(container);
	act(() => root.render(element));
	const view = {
		container,
		rerender: (next) => act(() => root.render(next)),
		unmount: () => act(() => root.unmount()),
	};
	mounted.push({ root, container });
	return view;
}

export const run = (action) => act(action);

export const settle = (ms = 0) => act(() => new Promise((resolve) => {
	setTimeout(resolve, ms);
}));

const WAIT_FOR_STEP_MS = 20;

export function waitFor(check, timeout = 3000) {
	const deadline = Date.now() + timeout;
	const attempt = async () => {
		try {
			return check();
		} catch (error) {
			if (Date.now() > deadline) { throw error; }
			await settle(WAIT_FOR_STEP_MS);
			return attempt();
		}
	};
	return attempt();
}

afterEach(() => {
	while (mounted.length > 0) {
		const { root, container } = mounted.pop();
		act(() => root.unmount());
		container.remove();
	}
});

const findByText = (elements, text) =>
	[...elements].find((element) => element.textContent === text);

export async function chooseInMenu(container, group, label) {
	if (!container.querySelector("[role=menu]")) {
		await run(() => container.querySelector(".menu__button").click());
	}
	const parent = findByText(
		container.querySelectorAll("[role=menuitem][aria-haspopup=menu]"),
		group,
	);
	if (parent.getAttribute("aria-expanded") !== "true") {
		await run(() => parent.click());
	}
	const item = findByText(
		container.querySelectorAll(".menu__flyout [role^=menuitem]"),
		label,
	);
	await run(() => item.click());
}

export async function confirmOutput(container, label) {
	const dialog = container.querySelector(".output-dialog");
	const boxes = [...dialog.querySelectorAll("input[type=checkbox]")];
	if (!boxes.some((box) => box.checked)) { await run(() => boxes[0].click()); }
	await run(() => findByText(dialog.querySelectorAll("button"), label).click());
}
