import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { SOUND_CUE_COLUMNS } from "../doc/soundColumns.js";
import { DepartmentSetup } from "./DepartmentSetup.jsx";
import { DepartmentEquipment } from "./DepartmentEquipment.jsx";
import { CrewBlock } from "./StaffSection.jsx";
import { TableBlock } from "./TableBlock.jsx";
import { ImageListBlock } from "./ImageListBlock.jsx";

export function SoundSection() {
	const { t } = useT();
	const {
		crew, plots, gallery, cues,
	} = useProject().departments.sound;
	const dispatch = useDispatch();
	const rowsOf = (list) => (type, rest) => dispatch({
		type: `DEPT_ROW_${type}`, department: "sound", list, ...rest,
	});
	return (
		<>
			<DepartmentSetup department="sound" />
			<CrewBlock
				num="2"
				title={t("sound.crew")}
				rows={crew}
				onRow={rowsOf("crew")}
			/>
			<DepartmentEquipment department="sound" num="3" />
			<ImageListBlock
				num="4"
				title={t("sound.plots")}
				hint={t("sound.plots.help")}
				items={plots}
				onRow={rowsOf("plots")}
			/>
			<ImageListBlock
				num="5"
				title={t("sound.gallery")}
				hint={t("sound.gallery.help")}
				items={gallery}
				onRow={rowsOf("gallery")}
				grid
			/>
			<TableBlock
				num="6"
				prefix="sound.cues"
				rows={cues}
				columns={SOUND_CUE_COLUMNS}
				badgeKey="num"
				previewKey="source"
				onRow={rowsOf("cues")}
			/>
		</>
	);
}
