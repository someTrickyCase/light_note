import { useState } from "react";
import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { FIXTURE_FIELDS } from "../doc/fixtureColumns.js";
import { Button, IconButton } from "../components/Button.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { Input } from "../components/Field.jsx";
import { cn } from "../components/cn.js";
import { GroupTitle } from "./GroupTitle.jsx";
import { CaptureImport } from "./CaptureImport.jsx";

const glyph = (codePoint) => String.fromCodePoint(codePoint);
const UP = glyph(0x21_91);
const DOWN = glyph(0x21_93);
const CROSS = glyph(0x27_15);
const SQUARE = glyph(0x25_A3);
const OPEN = glyph(0x25_BE);
const CLOSED = glyph(0x25_B8);
const MAIN_FIELDS = ["channel", "name", "qty", "patch", "mode"];
const DETAIL_FIELDS =
	FIXTURE_FIELDS.filter((key) => !MAIN_FIELDS.includes(key));
const WIDE_FIELDS = new Set(["name"]);
const WIDE_SIZE = 20;
const NARROW_SIZE = 4;

function useFixtureActions(id) {
	const d = useDispatch();
	return {
		update: (key) => (event) =>
			d({ type: "FIX_UPDATE", id, patch: { [key]: event.target.value } }),
		move: (step) => () => d({ type: "FIX_MOVE", id, step }),
		remove: () => d({ type: "FIX_DELETE", id }),
	};
}

function RowButtons({ fixture, isFirst, isLast }) {
	const { t } = useT();
	const { move, remove } = useFixtureActions(fixture.id);
	const buttons = [
		["common.moveUp", UP, move(-1), isFirst],
		["common.moveDown", DOWN, move(1), isLast],
		["common.delete", CROSS, remove, false],
	];
	return (
		<div className="fixture-grid__buttons">
			{buttons.map(([label, symbol, onClick, disabled]) => (
				<IconButton
					key={label}
					label={t(label)}
					onClick={onClick}
					disabled={disabled}
				>
					{symbol}
				</IconButton>
			))}
		</div>
	);
}

function FixtureDetails({ fixture, ...edges }) {
	const { t } = useT();
	const { update } = useFixtureActions(fixture.id);
	return (
		<tr className="fixture-grid__details">
			<td colSpan={MAIN_FIELDS.length + 1}>
				<div className="fixture-grid__fields">
					{DETAIL_FIELDS.map((key) => (
						<label key={key} className="fixture-grid__field">
							<span className="fixture-row__label">
								{t(`fixtures.col.${key}`)}
							</span>
							<Input value={fixture[key]} onChange={update(key)} />
						</label>
					))}
				</div>
				<RowButtons fixture={fixture} {...edges} />
			</td>
		</tr>
	);
}

function FixtureRow({ fixture, number, expanded, onToggle }) {
	const { t } = useT();
	const { update } = useFixtureActions(fixture.id);
	return (
		<tr className={cn(expanded && "is-expanded")}>
			{MAIN_FIELDS.map((key) => (
				<td key={key}>
					<Input
						className={cn(
							"fixture-grid__input",
							WIDE_FIELDS.has(key) && "fixture-grid__input--wide",
						)}
						size={WIDE_FIELDS.has(key) ? WIDE_SIZE : NARROW_SIZE}
						aria-label={`${t(`fixtures.col.${key}`)} ${number}`}
						value={fixture[key]}
						onChange={update(key)}
					/>
				</td>
			))}
			<td className="fixture-grid__toggle">
				<IconButton
					label={`${t("fixtures.details")} ${number}`}
					aria-expanded={expanded}
					onClick={onToggle}
				>
					{expanded ? OPEN : CLOSED}
				</IconButton>
			</td>
		</tr>
	);
}

function FixtureGrid({ fixtures }) {
	const { t } = useT();
	const [openId, setOpenId] = useState(null);
	return (
		<div className="tbl-wrap">
			<table className="tbl tbl--compact fixture-grid">
				<thead>
					<tr>
						{MAIN_FIELDS.map((key) => (
							<th key={key} scope="col">{t(`fixtures.col.${key}`)}</th>
						))}
						<th scope="col" aria-label={t("fixtures.details")} />
					</tr>
				</thead>
				<tbody>
					{fixtures.flatMap((fixture, index) => {
						const expanded = openId === fixture.id;
						const row = (
							<FixtureRow
								key={fixture.id}
								fixture={fixture}
								number={index + 1}
								expanded={expanded}
								onToggle={() => setOpenId(expanded ? null : fixture.id)}
							/>
						);
						return expanded ? [row, (
							<FixtureDetails
								key={`${fixture.id}-details`}
								fixture={fixture}
								isFirst={index === 0}
								isLast={index === fixtures.length - 1}
							/>
						)] : [row];
					})}
				</tbody>
			</table>
		</div>
	);
}

export function FixturesSection() {
	const { t, tn } = useT();
	const { fixtures } = useProject();
	const d = useDispatch();
	const total = fixtures.reduce((s, f) => s + (Number(f.qty) || 0), 0);
	return (
		<div className="editor__group">
			<GroupTitle num="4">
				{t("editor.fixtures")}
				{fixtures.length > 0 && (
					<span className="editor__title-meta">
						{tn("fixtures.total", total)}
					</span>
				)}
			</GroupTitle>
			<div className="editor__stack">
				{fixtures.length === 0 ? (
					<EmptyState glyph={SQUARE} title={t("fixtures.empty")} />
				) : (
					<FixtureGrid fixtures={fixtures} />
				)}
				<div className="editor__actions">
					<Button variant="ghost" onClick={() => d({ type: "FIX_ADD" })}>
						+ {t("fixtures.add")}
					</Button>
					<CaptureImport />
				</div>
			</div>
		</div>
	);
}
