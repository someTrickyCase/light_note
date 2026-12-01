const KIB = 1024;
const MIB = KIB * KIB;
const GIB = KIB * MIB;

export const LOW_SPACE_BYTES = GIB;

const inUnit = (bytes, unitBytes, digits, unitName) =>
	`${(bytes / unitBytes).toFixed(digits)} ${unitName}`;

export function formatBytes(n, t) {
	if (n < KIB) { return `${n} ${t("unit.b")}`; }
	if (n < MIB) { return inUnit(n, KIB, 1, t("unit.kb")); }
	if (n < GIB) { return inUnit(n, MIB, 2, t("unit.mb")); }
	return inUnit(n, GIB, 2, t("unit.gb"));
}

export function freeBytes(usedBytes, quotaBytes) {
	if (!quotaBytes) { return null; }
	return Math.max(0, quotaBytes - usedBytes);
}

export function isSpaceLow(usedBytes, quotaBytes) {
	const free = freeBytes(usedBytes, quotaBytes);
	return free !== null && free < LOW_SPACE_BYTES;
}
