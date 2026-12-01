import { useT } from "../i18n/I18nProvider.jsx";
import { IconButton } from "../components/Button.jsx";
import { GrowTextarea } from "../components/GrowTextarea.jsx";
import { Input } from "../components/Field.jsx";

const glyph = (codePoint) => String.fromCodePoint(codePoint);
const EM_DASH = glyph(0x20_14);
const ELLIPSIS = glyph(0x20_26);
const DOT = glyph(0x25_CF);
const OPEN = glyph(0x25_BE);
const CLOSED = glyph(0x25_B8);
const UP = glyph(0x21_91);
const DOWN = glyph(0x21_93);
const CROSS = glyph(0x27_15);
const PREVIEW_MAX = 80;
const PREVIEW_KEPT = 77;
const LINE_OR_SENTENCE_END = /\n|\.\s+/;
const DEFAULT_TRIGGER = "Go";

function collapsedPreview(c) {
	const txt = (c.info || c.name || c.cmd || "").trim();
	if (!txt) { return EM_DASH; }
	const firstLine = txt.split(LINE_OR_SENTENCE_END, 1)[0].trim();
	return firstLine.length > PREVIEW_MAX
		? `${firstLine.slice(0, PREVIEW_KEPT)}${ELLIPSIS}`
		: firstLine;
}

function CueHead({ cue, expanded, onToggle }) {
	const { t } = useT();
	const showsTrigger =
		!expanded && cue.trigger && cue.trigger !== DEFAULT_TRIGGER;
	return (
		<button
			type="button"
			className="cue-row__head"
			onClick={onToggle}
			aria-expanded={expanded}
		>
			<span className="cue-row__num">{cue.num}</span>
			<span className="cue-row__preview">{collapsedPreview(cue)}</span>
			{cue.cmd && !expanded
				? <span className="cue-row__cmd-dot" title={t("cues.hasCmd")}>
					{DOT}
				</span>
				: null}
			{showsTrigger
				? <span className="cue-row__trig">{cue.trigger}</span>
				: null}
			<span className="cue-row__chev" aria-hidden="true">
				{expanded ? OPEN : CLOSED}
			</span>
		</button>
	);
}

function CueFields({ cue, onPatch }) {
	const { t } = useT();
	const bind = (key, placeholderKey) => ({
		value: cue[key],
		onChange: (event) => onPatch({ [key]: event.target.value }),
		placeholder: t(placeholderKey),
	});
	return (
		<>
			<div className="cue-row__grid">
				<CueField label={t("cues.col.num")}>
					<Input
						value={String(cue.num)}
						onChange={(event) => onPatch({ num: event.target.value })}
					/>
				</CueField>
				<CueField label={t("cues.col.name")} wide>
					<Input {...bind("name", "cues.name.ph")} />
				</CueField>
				<CueField label={t("cues.col.trigger")}>
					<Input {...bind("trigger", "cues.trigger.ph")} />
				</CueField>
			</div>
			<CueField label={t("cues.col.info")}>
				<GrowTextarea {...bind("info", "cues.info.ph")} />
			</CueField>
			<CueField label={t("cues.col.cmd")}>
				<GrowTextarea {...bind("cmd", "cues.cmd.ph")} />
			</CueField>
		</>
	);
}

function CueActions({ onMoveUp, onMoveDown, onDelete, canUp, canDown }) {
	const { t } = useT();
	return (
		<div className="cue-row__actions">
			<IconButton
				label={t("common.moveUp")}
				onClick={onMoveUp}
				disabled={!canUp}
			>{UP}</IconButton>
			<IconButton
				label={t("common.moveDown")}
				onClick={onMoveDown}
				disabled={!canDown}
			>{DOWN}</IconButton>
			<IconButton
				label={t("common.delete")}
				onClick={onDelete}
			>{CROSS}</IconButton>
		</div>
	);
}

export function CueRow({ cue, expanded, onToggle, onPatch, ...actions }) {
	return (
		<div className={`cue-row${expanded ? " is-expanded" : ""}`}>
			<CueHead cue={cue} expanded={expanded} onToggle={onToggle} />
			{expanded ? <div className="cue-row__body">
					<CueFields cue={cue} onPatch={onPatch} />
					<CueActions {...actions} />
				</div> : null}
		</div>
	);
}

function CueField({ label, children, wide }) {
	return (
		<label className={`cue-row__field${wide ? " cue-row__field--wide" : ""}`}>
			<span className="cue-row__label">{label}</span>
			{children}
		</label>
	);
}
