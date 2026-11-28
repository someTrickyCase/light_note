import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { SOFFIT_COLUMNS } from "../doc/riggingColumns.js";
import { Field, Input } from "../components/Field.jsx";
import { GroupTitle } from "./GroupTitle.jsx";
import { TableBlock } from "./TableBlock.jsx";

const SOFFITS = { department: "rigging", list: "soffits" };

export function RiggingSetupSection() {
	const { t } = useT();
	const { time, soffits } = useProject().departments.rigging;
	const dispatch = useDispatch();
	const onRow = (type, rest) =>
		dispatch({ type: `DEPT_ROW_${type}`, ...SOFFITS, ...rest });
	return (
		<>
			<div className="editor__group">
				<GroupTitle num="1">{t("rigging.setup")}</GroupTitle>
				<Field label={t("rigging.setup.time")}>
					<Input
						value={time}
						onChange={(event) =>
							dispatch({ type: "RIGGING_TIME", value: event.target.value })}
						placeholder={t("rigging.setup.time.ph")}
					/>
				</Field>
			</div>
			<TableBlock
				num="1.2"
				prefix="rigging.soffits"
				rows={soffits}
				columns={SOFFIT_COLUMNS}
				badgeKey="height"
				previewKey="name"
				onRow={onRow}
			/>
		</>
	);
}
