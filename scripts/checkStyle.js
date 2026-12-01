import fs from "node:fs";
import process from "node:process";
import { LEGACY } from "./styleLegacy.js";
import { problemsOf } from "./styleRules.js";

const toPosix = (path) => path.replaceAll("\\", "/");

const files = ["index.html", ...fs.globSync("src/**/*.css")]
	.map((path) => toPosix(path))
	.filter((path) => !LEGACY.includes(path));

const problems = files.flatMap((path) =>
	problemsOf(path, fs.readFileSync(path, "utf8")));

for (const problem of problems) {
	console.error(problem);
}
process.exitCode = problems.length > 0 ? 1 : 0;
