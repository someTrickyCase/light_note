import { describe, expect, it } from "vitest";
import { Linter } from "eslint/universal";
import {
	MAX_LINE,
	longLines,
	markupComments,
	nonAsciiLines,
	problemsOf,
} from "../scripts/styleRules.js";
import { localPlugin } from "../scripts/eslintLocal.js";

const line = (length) => "x".repeat(length);
const DASH = String.fromCodePoint(0x20_14);

describe("style rules: plain text", () => {
	it("finds lines over 80 characters; a tab counts as one", () => {
		const text = [
			line(MAX_LINE), line(MAX_LINE + 1), `\t${line(MAX_LINE - 1)}`,
		].join("\n");
		expect(longLines(text)).toEqual([2]);
		expect(longLines(`${line(MAX_LINE)}\r\n${line(MAX_LINE)}`)).toEqual([]);
	});

	it("finds lines with non-ASCII characters", () => {
		expect(nonAsciiLines(`a\nb ${DASH} c\nd`)).toEqual([2]);
	});

	it("finds comments in CSS and HTML, not // inside a value", () => {
		const text = [
			"a { color: red; }",
			"/* note */",
			"<!-- note -->",
			"  // note",
			"b { background: url(//x.png); }",
		].join("\n");
		expect(markupComments(text)).toEqual([2, 3, 4]);
	});

	it("lists every problem of a file with its line", () => {
		const text = `/* ${DASH} */\n${line(MAX_LINE + 1)}`;
		expect(problemsOf("a.css", text)).toEqual([
			"a.css:1 comment",
			"a.css:1 non-ASCII character",
			`a.css:2 line longer than ${MAX_LINE}`,
		]);
	});
});

describe("style rules: ESLint plugin", () => {
	const lint = (code) => new Linter({ configType: "flat", cwd: "/" })
		.verify(code, [{
			plugins: { local: localPlugin },
			linterOptions: { noInlineConfig: true },
			rules: {
				"local/no-comments": "error",
				"local/ascii-only": "error",
				"local/max-len": "error",
			},
		}])
		.filter((message) => message.ruleId)
		.map((message) => `${message.line} ${message.ruleId}`);

	it("reports every comment except a license note at the top", () => {
		expect(lint("/* License: MIT */\nconst a = 1;\n")).toEqual([]);
		expect(lint("const a = 1; // why\n/* note */\nconst b = a;\n"))
			.toEqual(["1 local/no-comments", "2 local/no-comments"]);
		expect(lint("const a = 1;\n/* License: MIT */\n"))
			.toEqual(["2 local/no-comments"]);
	});

	it("reports non-ASCII characters and long lines", () => {
		const code = `const a = "${DASH}";\nconst b = "${line(MAX_LINE)}";\n`;
		expect(lint(code)).toEqual(["1 local/ascii-only", "2 local/max-len"]);
	});

	it("an eslint-disable comment is itself reported and does nothing",
		() => {
		const code = "// eslint-disable-next-line local/max-len\n"
			+ `const b = "${line(MAX_LINE)}";\n`;
		expect(lint(code))
			.toEqual(["1 local/no-comments", "2 local/max-len"]);
	});
});
