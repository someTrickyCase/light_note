import { forwardRef, useLayoutEffect, useState } from "react";
import { cn } from "./cn.js";

const MIN_ROWS = 1;
const MAX_ROWS = 8;

function createHiddenMirrorOf(element, style) {
	const mirror = document.createElement("div");
	mirror.style.position = "absolute";
	mirror.style.visibility = "hidden";
	mirror.style.whiteSpace = "pre-wrap";
	mirror.style.wordBreak = "break-word";
	mirror.style.overflowWrap = "anywhere";
	mirror.style.boxSizing = "border-box";
	mirror.style.width = `${element.clientWidth}px`;
	mirror.style.padding = style.padding;
	mirror.style.font = style.font;
	mirror.textContent = element.value || "";
	return mirror;
}

function measureTextHeight(element, style) {
	const mirror = createHiddenMirrorOf(element, style);
	document.body.append(mirror);
	const height = mirror.scrollHeight;
	mirror.remove();
	return height;
}

function countWrappedLines(element) {
	if (!element) { return MIN_ROWS; }
	const style = globalThis.getComputedStyle(element);
	const lineHeight = Number.parseFloat(style.lineHeight);
	if (!lineHeight || Number.isNaN(lineHeight)) { return MIN_ROWS; }
	const height = measureTextHeight(element, style);
	const lines = Math.max(MIN_ROWS, Math.ceil(height / lineHeight));
	return Math.min(MAX_ROWS, lines);
}

export const GrowTextarea = forwardRef(function GrowTextarea(
	{ className, mono, selectOnFocus = true, value, ...rest },
	ref
) {
	const [rows, setRows] = useState(MIN_ROWS);

	useLayoutEffect(() => {
		const element = ref && ref.current;
		if (!element) { return; }
		setRows(countWrappedLines(element));
	}, [ref, value]);

	return (
		<textarea
			ref={ref}
			rows={rows}
			value={value}
			className={cn(
				"textarea",
				mono && "textarea--mono",
				"textarea--grow",
				className
			)}
			onFocus={selectOnFocus ? (event) => event.target.select() : undefined}
			{...rest}
		/>
	);
});
