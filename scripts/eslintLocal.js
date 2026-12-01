import { MAX_LINE, longLines, nonAsciiLines } from "./styleRules.js";

const LICENSE = /license|spdx/iu;

const isLicenseNote = (comment) =>
	comment.range[0] === 0 && LICENSE.test(comment.value);

const isAllowed = (comment) =>
	comment.type === "Shebang" || isLicenseNote(comment);

const rule = (message, check) => ({
	meta: { type: "suggestion", schema: [], messages: { found: message } },
	create: (context) => ({ Program: () => check(context) }),
});

const lineRule = (message, findLines) => rule(message, (context) => {
	for (const line of findLines(context.sourceCode.text)) {
		context.report({ loc: { line, column: 0 }, messageId: "found" });
	}
});

const noComments = rule(
	"No comments: let names, small functions and tests explain the code.",
	(context) => {
		for (const comment of context.sourceCode.getAllComments()) {
			if (!isAllowed(comment)) {
				context.report({ loc: comment.loc, messageId: "found" });
			}
		}
	},
);

export const localPlugin = {
	rules: {
		"no-comments": noComments,
		"ascii-only": lineRule(
			"ASCII only: build other characters from code points.",
			nonAsciiLines,
		),
		"max-len": lineRule(
			`Keep lines at ${MAX_LINE} characters or fewer.`,
			longLines,
		),
	},
};
