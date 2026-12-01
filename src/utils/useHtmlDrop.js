import { useEffect, useRef } from "react";

export const isHtmlFile = (file) =>
	file.type === "text/html" || /\.html?$/i.test(file.name);

const hasFiles = (event) =>
	Boolean(event.dataTransfer?.types?.includes("Files"));

const firstHtmlFile = (files) =>
	[...files].find((file) => isHtmlFile(file)) ?? null;

export function useHtmlDrop(onDrop) {
	const onDropRef = useRef(onDrop);
	useEffect(() => { onDropRef.current = onDrop; });

	useEffect(() => {
		const onDragOver = (event) => {
			if (hasFiles(event)) { event.preventDefault(); }
		};
		const onWindowDrop = (event) => {
			if (event.defaultPrevented || !hasFiles(event)) { return; }
			event.preventDefault();
			onDropRef.current(firstHtmlFile(event.dataTransfer.files));
		};
		globalThis.addEventListener("dragover", onDragOver);
		globalThis.addEventListener("drop", onWindowDrop);
		return () => {
			globalThis.removeEventListener("dragover", onDragOver);
			globalThis.removeEventListener("drop", onWindowDrop);
		};
	}, []);
}
