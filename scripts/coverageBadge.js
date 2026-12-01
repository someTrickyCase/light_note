const REQUIRED_COVERAGE = 95;
const WEAK_COVERAGE = 80;

const oneDecimal = (value) => Math.round(value * 10) / 10;

function colorOf(percent) {
	if (percent >= REQUIRED_COVERAGE) { return "brightgreen"; }
	if (percent >= WEAK_COVERAGE) { return "yellow"; }
	return "red";
}

export function badgeOf(summary) {
	const percent = summary.total.lines.pct;
	return {
		schemaVersion: 1,
		label: "coverage",
		message: `${oneDecimal(percent)}%`,
		color: colorOf(percent),
	};
}
