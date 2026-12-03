import { useRef, useState } from "react";
import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Button } from "../components/Button.jsx";
import { ChoiceDialog } from "../components/ChoiceDialog.jsx";
import { parseCaptureReport } from "../utils/capture.js";
import { pushToast } from "../utils/toast.js";

const UP_ARROW = String.fromCodePoint(0x21_91);
const OK_TOAST_MS = 6000;

function useCaptureImport() {
	const { t, tn } = useT();
	const { fixtures } = useProject();
	const d = useDispatch();
	const [pending, setPending] = useState(null);
	const apply = (rows) => {
		d({ type: "FIX_REPLACE", fixtures: rows });
		setPending(null);
		pushToast({
			tone: "ok", ttl: OK_TOAST_MS, msg: tn("capture.import.ok", rows.length),
		});
	};
	const importFile = async (file) => {
		const { fixtures: rows, error } = parseCaptureReport(await file.text());
		if (error) {
			const reason = t(`capture.error.${error}`);
			pushToast({ tone: "err", msg: tn("capture.import.fail", reason) });
			return;
		}
		if (fixtures.length > 0) { setPending(rows); } else { apply(rows); }
	};
	return {
		pending, current: fixtures.length, importFile, apply,
		cancel: () => setPending(null),
	};
}

export function CaptureImport() {
	const { t, tn } = useT();
	const fileRef = useRef(null);
	const { pending, current, importFile, apply, cancel } = useCaptureImport();
	const allowPickingSameFileAgain = () => { fileRef.current.value = ""; };
	return (
		<>
			<Button variant="ghost" onClick={() => fileRef.current?.click()}>
				{UP_ARROW} {t("capture.import")}
			</Button>
			<input
				ref={fileRef}
				type="file"
				accept=".htm,.html,text/html"
				hidden
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) { importFile(file); }
					allowPickingSameFileAgain();
				}}
			/>
			<ChoiceDialog
				open={pending !== null}
				title={t("capture.replace.title")}
				cancelLabel={t("common.cancel")}
				onCancel={cancel}
				choices={[{
					label: t("capture.replace.ok"),
					variant: "danger",
					onSelect: () => apply(pending),
				}]}
			>
				{pending ? tn("capture.replace.text", current, pending.length) : null}
			</ChoiceDialog>
		</>
	);
}
