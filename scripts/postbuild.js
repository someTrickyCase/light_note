import fs from "node:fs";
import path from "node:path";

const distribution = path.resolve("dist");
const indexPath = path.join(distribution, "index.html");
const cssPath = path.join(distribution, "light-note.css");

const MODULE_SCRIPT =
	/<script type="module" crossorigin src="\.\/light-note\.js"><\/script>/;
const CLASSIC_DEFERRED_SCRIPT =
	'<script defer src="./light-note.js"></script>';
const STYLESHEET_LINK = /<link rel="stylesheet"[^>]*light-note\.css[^>]*>/;

function withClassicScript(html) {
	if (!MODULE_SCRIPT.test(html)) {
		console.warn(
			"  postbuild: module <script> tag not found, check dist/index.html",
		);
	}
	return html.replace(MODULE_SCRIPT, CLASSIC_DEFERRED_SCRIPT);
}

const withoutStylesheetLink = (html) => html.replace(STYLESHEET_LINK, "");

function removeLeftoverCss() {
	if (fs.existsSync(cssPath)) {
		fs.unlinkSync(cssPath);
		console.log("  removed", cssPath);
	}
}

const builtHtml = fs.readFileSync(indexPath, "utf8");
fs.writeFileSync(
	indexPath,
	withoutStylesheetLink(withClassicScript(builtHtml)),
);
removeLeftoverCss();

console.log("postbuild ok");
