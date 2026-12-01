export const MAX_LINE = 80;

const LAST_ASCII = 0x7F;
const COMMENT = /\/\*|<!--|^\s*\/\//u;

const isNonAscii = (character) => character.codePointAt(0) > LAST_ASCII;

const linesWhere = (text, test) => text
	.split(/\r?\n/u)
	.flatMap((line, index) => (test(line) ? [index + 1] : []));

export const longLines = (text) =>
	linesWhere(text, (line) => line.length > MAX_LINE);

const hasNonAscii = (line) =>
	[...line].some((character) => isNonAscii(character));

export const nonAsciiLines = (text) =>
	linesWhere(text, (line) => hasNonAscii(line));

export const markupComments = (text) =>
	linesWhere(text, (line) => COMMENT.test(line));

const CHECKS = [
	[markupComments, "comment"],
	[nonAsciiLines, "non-ASCII character"],
	[longLines, `line longer than ${MAX_LINE}`],
];

export const problemsOf = (path, text) => CHECKS
	.flatMap(([find, problem]) => find(text)
		.map((line) => ({ line, message: `${path}:${line} ${problem}` })))
	.toSorted((first, second) => first.line - second.line)
	.map((found) => found.message);
