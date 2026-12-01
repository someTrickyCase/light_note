import { useEffect, useRef } from "react";
import { storage } from "../state/storage.js";
import { formatBytes, freeBytes, isSpaceLow } from "./storageQuota.js";
import { dismissToast, pushToast, updateToast } from "./toast.js";

const WAIT_FOR_SAVE_MS = 800;
const STAYS_UNTIL_CLOSED = 0;

const lowSpaceMessage = (free, t, tn) =>
	tn("storage.lowSpace", formatBytes(free, t));

export function useSpaceWarning(project, t, tn) {
	const browserAnsweredRef = useRef(false);
	const warningIdRef = useRef(null);
	const freeAtWarningRef = useRef(null);

	useEffect(() => {
		if (warningIdRef.current !== null) {
			updateToast(warningIdRef.current, {
				msg: lowSpaceMessage(freeAtWarningRef.current, t, tn),
			});
		}
	}, [t, tn]);

	useEffect(() => {
		let alive = true;
		const showWarning = (free) => {
			freeAtWarningRef.current = free;
			warningIdRef.current = pushToast({
				tone: "warn", msg: lowSpaceMessage(free, t, tn),
				ttl: STAYS_UNTIL_CLOSED,
			});
		};
		const hideWarning = () => {
			dismissToast(warningIdRef.current);
			warningIdRef.current = null;
		};
		const check = ({ usedBytes, quotaBytes }) => {
			if (!alive) { return; }
			browserAnsweredRef.current = true;
			const low = isSpaceLow(usedBytes, quotaBytes);
			const shown = warningIdRef.current !== null;
			if (low && !shown) { showWarning(freeBytes(usedBytes, quotaBytes)); }
			if (!low && shown) { hideWarning(); }
		};
		const delay = browserAnsweredRef.current ? WAIT_FOR_SAVE_MS : 0;
		const timer = setTimeout(() => storage.estimate().then(check), delay);
		return () => {
			alive = false;
			clearTimeout(timer);
		};
	}, [project, t, tn]);
}
