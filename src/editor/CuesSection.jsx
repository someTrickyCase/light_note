import { useMemo, useRef, useState } from "react";
import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Button } from "../components/Button.jsx";
import { Input } from "../components/Field.jsx";
import { Toast } from "../components/Toast.jsx";
import { CueRow } from "./CueRow.jsx";
import { GroupTitle } from "./GroupTitle.jsx";
import { parseMA2 } from "../utils/ma2.js";
import { pushToast } from "../utils/toast.js";

const UP_ARROW = String.fromCodePoint(0x21_91);

function cueMatches(c, q) {
	return (
		(c.name || "").toLowerCase().includes(q) ||
		(c.info || "").toLowerCase().includes(q) ||
		(c.cmd || "").toLowerCase().includes(q) ||
		String(c.num || "").includes(q)
	);
}

function renumberInOrder(list) {
	return list.map((c, position) => ({ ...c, num: position + 1 }));
}

function useCueImport({ onImported }) {
	const { tn } = useT();
	const d = useDispatch();
	const translateWarning = (warning) =>
		tn(`ma2.warn.${warning.code}`, warning.detail);
	const failWith = (key, detail) =>
		pushToast({ tone: "err", msg: tn(key, detail) });

	return async (file) => {
		if (!file) { return; }
		try {
			const text = await file.text();
			const { cues, warnings } = parseMA2(text);
			if (cues.length === 0) {
				failWith(
					"cues.import.fail",
					warnings[0] && translateWarning(warnings[0]),
				);
				return;
			}
			d({ type: "CUES_REPLACE", cues });
			onImported();
			const okMessage = tn("cues.import.ok", cues.length);
			pushToast({ tone: "ok", ttl: 6000, msg: okMessage });
			if (warnings.length > 0) {
				const lines = warnings.map((warning) => translateWarning(warning));
				pushToast({ tone: "warn", ttl: 0, msg: lines.join("\n") });
			}
		} catch (error) {
			failWith("cues.import.readError", error.message || error);
		}
	};
}

function CueList({ cues, filtered, expandedId, setExpandedId, move }) {
	const d = useDispatch();
	return (
		<div className="cue-list" role="list">
			{filtered.map((c) => {
				const fullIndex = cues.findIndex((x) => x.id === c.id);
				return (
					<CueRow
						key={c.id}
						cue={c}
						expanded={expandedId === c.id}
						onToggle={() => setExpandedId(expandedId === c.id ? null : c.id)}
						onPatch={(patch) => d({ type: "CUE_UPDATE", id: c.id, patch })}
						onDelete={() => d({ type: "CUE_DELETE", id: c.id })}
						onMoveUp={() => move(c.id, -1)}
						onMoveDown={() => move(c.id, 1)}
						canUp={fullIndex > 0}
						canDown={fullIndex < cues.length - 1}
					/>
				);
			})}
		</div>
	);
}

function CueImportActions({ onImport }) {
	const { t } = useT();
	const d = useDispatch();
	const fileRef = useRef(null);
	const allowPickingSameFileAgain = () => { fileRef.current.value = ""; };
	return (
		<div className="editor__actions">
			<Button variant="ghost" onClick={() => d({ type: "CUE_ADD" })}>
				+ {t("cues.add")}
			</Button>
			<Button variant="ghost" onClick={() => fileRef.current?.click()}>
				{UP_ARROW} {t("cues.import")}
			</Button>
			<input
				ref={fileRef}
				type="file"
				accept=".xml,text/xml"
				hidden
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) { onImport(file); }
					allowPickingSameFileAgain();
				}}
			/>
		</div>
	);
}

export function CuesSection() {
	const { t, tn } = useT();
	const p = useProject();
	const d = useDispatch();
	const [expandedId, setExpandedId] = useState(null);
	const [query, setQuery] = useState("");
	const onImport = useCueImport({ onImported: () => setExpandedId(null) });

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		if (!q) { return p.cues; }
		return p.cues.filter((c) => cueMatches(c, q));
	}, [p.cues, query]);

	const move = (id, direction) => {
		const index = p.cues.findIndex((c) => c.id === id);
		const target = index + direction;
		if (index === -1 || target < 0 || target >= p.cues.length) { return; }
		const list = [...p.cues];
		[list[index], list[target]] = [list[target], list[index]];
		d({ type: "CUES_REPLACE", cues: renumberInOrder(list) });
	};

	return (
		<div className="editor__group">
			<GroupTitle num="5">{t("editor.cues")}</GroupTitle>
			<div className="editor__stack">
				{p.cues.length === 0 ? (
					<Toast tone="info">{t("cues.empty")}</Toast>
				) : (
					<>
						<Input
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder={t("cues.search.ph")}
						/>
						{filtered.length === 0 ? (
							<Toast tone="warn">{tn("cues.search.empty", query)}</Toast>
						) : (
							<>
								<CueList
									cues={p.cues}
									filtered={filtered}
									expandedId={expandedId}
									setExpandedId={setExpandedId}
									move={move}
								/>
								{query ? <div className="field__hint" style={{ margin: 0 }}>
										{tn("cues.summary", filtered.length, p.cues.length)}
									</div> : null}
							</>
						)}
					</>
				)}
				<CueImportActions onImport={onImport} />
				<p className="field__hint" style={{ margin: 0 }}>
					{t("cues.import.hint")}
				</p>
			</div>
		</div>
	);
}
