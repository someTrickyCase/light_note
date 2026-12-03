const KILO = 1000;
const FIRST_NUMBER = /\d+(?:[.,]\d+)?/;
const KILOWATTS = /kw/i;

function firstNumber(text) {
	const match = FIRST_NUMBER.exec(text);
	return match ? Number(match[0].replace(",", ".")) : null;
}

function watts(text) {
	const value = firstNumber(text);
	if (value === null) { return null; }
	return KILOWATTS.test(text) ? value * KILO : value;
}

const countOf = (row) => Number(row.qty) || 0;

function sumTimesCount(rows, read) {
	const values = rows
		.map((row) => [read(row), countOf(row)])
		.filter(([value]) => value !== null);
	if (values.length === 0) { return null; }
	let total = 0;
	for (const [value, count] of values) { total += value * count; }
	return total;
}

export function fixtureTotals(rows) {
	let units = 0;
	for (const row of rows) { units += countOf(row); }
	return {
		units,
		weight: sumTimesCount(rows, (row) => firstNumber(row.weight)),
		power: sumTimesCount(rows, (row) => watts(row.rating)),
	};
}
