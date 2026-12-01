const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LONG_DATE_IN_UTC = {
	day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
};

const isSameCalendarDay = (date, month, day) =>
	date.getUTCMonth() === month - 1 && date.getUTCDate() === day;

export function formatDate(value, locale) {
	const match = ISO_DATE.exec(value);
	if (!match) { return value; }
	const [year, month, day] = match.slice(1).map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	if (!isSameCalendarDay(date, month, day)) { return value; }
	return new Intl.DateTimeFormat(locale, LONG_DATE_IN_UTC).format(date);
}
