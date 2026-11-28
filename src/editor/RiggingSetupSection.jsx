import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import {
	RIGGING_CUE_COLUMNS,
	SOFFIT_COLUMNS,
} from "../doc/riggingColumns.js";
import { Field, Input } from "../components/Field.jsx";
import { GroupTitle } from "./GroupTitle.jsx";
import { TableBlock } from "./TableBlock.jsx";
import { CrewBlock } from "./StaffSection.jsx";
import { ImageListBlock } from "./ImageListBlock.jsx";

export function RiggingSetupSection() {
	const { t } = useT();
	const {
		time, soffits, crew, plots, gallery, cues,
	} = useProject().departments.rigging;
	const dispatch = useDispatch();
	const rowsOf = (list) => (type, rest) =>
		dispatch({
			type: `DEPT_ROW_${type}`,
			department: "rigging",
			list,
			...rest,
		});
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
				num="2"
				prefix="rigging.soffits"
				rows={soffits}
				columns={SOFFIT_COLUMNS}
				badgeKey="height"
				previewKey="name"
				onRow={rowsOf("soffits")}
			/>
			<CrewBlock
				num="3"
				title={t("rigging.crew")}
				rows={crew}
				onRow={rowsOf("crew")}
			/>
			<ImageListBlock
				num="4"
				title={t("rigging.plots")}
				hint={t("rigging.plots.help")}
				items={plots}
				onRow={rowsOf("plots")}
			/>
			<ImageListBlock
				num="5"
				title={t("rigging.gallery")}
				hint={t("rigging.plots.help")}
				items={gallery}
				onRow={rowsOf("gallery")}
				grid
			/>
			<TableBlock
				num="6"
				prefix="rigging.cues"
				rows={cues}
				columns={RIGGING_CUE_COLUMNS}
				badgeKey="num"
				previewKey="what"
				onRow={rowsOf("cues")}
			/>
		</>
	);
}
