import { useState } from "react";
import { useT } from "../i18n/I18nProvider.jsx";
import { Button, IconButton } from "../components/Button.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { GrowTextarea } from "../components/GrowTextarea.jsx";
import { Input } from "../components/Field.jsx";
import { cn } from "../components/cn.js";
import { GroupTitle } from "./GroupTitle.jsx";

const glyph = (codePoint) => String.fromCodePoint(codePoint);
const OPEN = glyph(0x25_BE);
const CLOSED = glyph(0x25_B8);
const UP = glyph(0x21_91);
const DOWN = glyph(0x21_93);
const CROSS = glyph(0x27_15);
const LAST_ROW = Symbol("last row");
const FIELD = "fixture-row__field fixture-row__field--wide";
const LONG_FIELD = "fixture-row__field--long";

const Control = ({ long, ...props }) =>
	(long ? <GrowTextarea {...props} /> : <Input {...props} />);

function TableRow({ row, block, expanded, onToggle, isFirst, isLast }) {
	const { t } = useT();
	const { prefix, columns, badgeKey, previewKey } = block;
	const { id } = row;
	const patch = (key) => (event) =>
		block.onRow("UPDATE", { id, patch: { [key]: event.target.value } });
	const move = (step) => () => block.onRow("MOVE", { id, step });
	const actions = [
		["common.moveUp", UP, move(-1), isFirst],
		["common.moveDown", DOWN, move(1), isLast],
		["common.delete", CROSS, () => block.onRow("DELETE", { id }), false],
	];
	return (
		<div className={`fixture-row${expanded ? " is-expanded" : ""}`}>
			<button
				type="button"
				className="fixture-row__head"
				onClick={onToggle}
				aria-expanded={expanded}
			>
				<span className="fixture-row__qty">{row[badgeKey]}</span>
				<span className="fixture-row__preview">{row[previewKey]}</span>
				<span className="fixture-row__chev" aria-hidden="true">
					{expanded ? OPEN : CLOSED}
				</span>
			</button>
			{expanded ? (
				<div className="fixture-row__body">
					<div className="fixture-row__grid">
						{columns.map((column) => (
							<label
								className={cn(FIELD, (column.long || column.full) && LONG_FIELD)}
								key={column.key}
							>
								<span className="fixture-row__label">
									{t(`${prefix}.col.${column.key}`)}
								</span>
								<Control
									long={column.long}
									value={row[column.key]}
									onChange={patch(column.key)}
								/>
							</label>
						))}
					</div>
					<div className="fixture-row__actions">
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
				</div>
			) : null}
		</div>
	);
}

export function TableBlock({ num, rows, ...block }) {
	const { t } = useT();
	const [expandedId, setExpandedId] = useState(null);
	const isOpen = (row, index) => expandedId === row.id
		|| (expandedId === LAST_ROW && index === rows.length - 1);
	const toggle = (row, index) =>
		setExpandedId(isOpen(row, index) ? null : row.id);
	const add = () => {
		block.onRow("ADD");
		setExpandedId(LAST_ROW);
	};
	return (
		<div className="editor__group">
			<GroupTitle num={num}>{t(`${block.prefix}.title`)}</GroupTitle>
			<div className="editor__stack">
				{rows.length === 0 ? (
					<EmptyState title={t(`${block.prefix}.empty`)} />
				) : (
					<div className="fixture-list" role="list">
						{rows.map((row, index) => (
							<TableRow
								key={row.id}
								row={row}
								block={block}
								expanded={isOpen(row, index)}
								onToggle={() => toggle(row, index)}
								isFirst={index === 0}
								isLast={index === rows.length - 1}
							/>
						))}
					</div>
				)}
				<Button variant="ghost" onClick={add}>
					+ {t(`${block.prefix}.add`)}
				</Button>
			</div>
		</div>
	);
}
