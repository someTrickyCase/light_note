import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Button, IconButton } from "../components/Button.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { Input } from "../components/Field.jsx";
import { cn } from "../components/cn.js";
import { GroupTitle } from "./GroupTitle.jsx";

const glyph = (codePoint) => String.fromCodePoint(codePoint);
const UP = glyph(0x21_91);
const DOWN = glyph(0x21_93);
const CROSS = glyph(0x27_15);
const SQUARE = glyph(0x25_A3);
const FIXTURE_FIELDS = ["type", "qty", "info"];
const WIDE_FIELDS = new Set(["type", "info"]);
const WIDE_SIZE = 20;
const NARROW_SIZE = 4;

function FixtureRow({ fixture, number, isFirst, isLast }) {
	const { t } = useT();
	const d = useDispatch();
	const { id } = fixture;
	const update = (key) => (event) =>
		d({ type: "FIX_UPDATE", id, patch: { [key]: event.target.value } });
	const move = (step) => () => d({ type: "FIX_MOVE", id, step });
	const actions = [
		["common.moveUp", UP, move(-1), isFirst],
		["common.moveDown", DOWN, move(1), isLast],
		["common.delete", CROSS, () => d({ type: "FIX_DELETE", id }), false],
	];
	return (
		<tr>
			{FIXTURE_FIELDS.map((key) => (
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
			<td className="fixture-grid__actions">
				<div className="fixture-grid__buttons">
					{actions.map(([label, symbol, onClick, disabled]) => (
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
			</td>
		</tr>
	);
}

function FixtureGrid({ fixtures }) {
	const { t } = useT();
	return (
		<div className="tbl-wrap">
			<table className="tbl tbl--compact fixture-grid">
				<thead>
					<tr>
						{FIXTURE_FIELDS.map((key) => (
							<th key={key} scope="col">{t(`fixtures.col.${key}`)}</th>
						))}
						<th
							scope="col"
							className="fixture-grid__actions"
							aria-label={t("fixtures.col.actions")}
						/>
					</tr>
				</thead>
				<tbody>
					{fixtures.map((fixture, index) => (
						<FixtureRow
							key={fixture.id}
							fixture={fixture}
							number={index + 1}
							isFirst={index === 0}
							isLast={index === fixtures.length - 1}
						/>
					))}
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
				<Button variant="ghost" onClick={() => d({ type: "FIX_ADD" })}>
					+ {t("fixtures.add")}
				</Button>
			</div>
		</div>
	);
}
