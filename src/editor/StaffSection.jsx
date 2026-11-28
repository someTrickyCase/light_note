import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Button, IconButton } from "../components/Button.jsx";
import { EmptyState } from "../components/EmptyState.jsx";
import { Input } from "../components/Field.jsx";
import { crewTotal } from "../doc/DocStaff.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

const glyph = (codePoint) => String.fromCodePoint(codePoint);
const SQUARE = glyph(0x25_A3);
const CROSS = glyph(0x27_15);

function CrewRow({ row, onRow }) {
	const { t } = useT();
	const update = (key) => (event) =>
		onRow("UPDATE", { id: row.id, patch: { [key]: event.target.value } });
	return (
		<div className="fix-row">
			<Input
				value={row.role}
				placeholder={t("staff.role.ph")}
				onChange={update("role")}
			/>
			<Input
				type="number"
				min="0"
				value={row.qty}
				placeholder={t("staff.qty.ph")}
				onChange={update("qty")}
			/>
			<IconButton
				label={t("common.delete")}
				onClick={() => onRow("DELETE", { id: row.id })}
			>
				{CROSS}
			</IconButton>
		</div>
	);
}

export function CrewBlock({ num, title, rows, onRow }) {
	const { t, tn } = useT();
	return (
		<div className="editor__group">
			<GroupTitle num={num}>
				{title}
				{rows.length > 0 && (
					<span className="editor__title-meta">
						{tn("staff.total", crewTotal(rows))}
					</span>
				)}
			</GroupTitle>
			<div className="editor__stack">
				{rows.length === 0
					? <EmptyState glyph={SQUARE} title={t("staff.empty")} />
					: rows.map((row) =>
						<CrewRow key={row.id} row={row} onRow={onRow} />)}
				<Button variant="ghost" onClick={() => onRow("ADD")}>
					+ {t("staff.add")}
				</Button>
			</div>
		</div>
	);
}

export function StaffSection() {
	const { t } = useT();
	const { staff } = useProject().times;
	const dispatch = useDispatch();
	return (
		<CrewBlock
			num="3"
			title={t("times.staff")}
			rows={staff}
			onRow={(type, rest) => dispatch({ type: `STAFF_${type}`, ...rest })}
		/>
	);
}
