import { dataURLToBlob, makePng } from "./helpers.js";
import { run } from "./react.jsx";

export const pngFile = (name, color) =>
	new File([dataURLToBlob(makePng(30, 20, color))], name, { type: "image/png" });

export function chooseFiles(input, files) {
	const transfer = new DataTransfer();
	for (const file of files) { transfer.items.add(file); }
	input.files = transfer.files;
	return run(() => {
		input.dispatchEvent(new Event("change", { bubbles: true }));
	});
}
