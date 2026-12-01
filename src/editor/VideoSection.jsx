import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { VIDEO_CUE_COLUMNS } from "../doc/videoColumns.js";
import { DepartmentSetup } from "./DepartmentSetup.jsx";
import { DepartmentEquipment } from "./DepartmentEquipment.jsx";
import { CrewBlock } from "./StaffSection.jsx";
import { TableBlock } from "./TableBlock.jsx";
import { ImageListBlock } from "./ImageListBlock.jsx";

export function VideoSection() {
	const { t } = useT();
	const {
		crew, plots, gallery, cues,
	} = useProject().departments.video;
	const dispatch = useDispatch();
	const rowsOf = (list) => (type, rest) => dispatch({
		type: `DEPT_ROW_${type}`, department: "video", list, ...rest,
	});
	return (
		<>
			<DepartmentSetup department="video" />
			<CrewBlock
				num="2"
				title={t("video.crew")}
				rows={crew}
				onRow={rowsOf("crew")}
			/>
			<DepartmentEquipment department="video" num="3" />
			<ImageListBlock
				num="4"
				title={t("video.plots")}
				hint={t("video.plots.help")}
				items={plots}
				onRow={rowsOf("plots")}
			/>
			<ImageListBlock
				num="5"
				title={t("video.gallery")}
				hint={t("video.gallery.help")}
				items={gallery}
				onRow={rowsOf("gallery")}
				grid
			/>
			<TableBlock
				num="6"
				prefix="video.cues"
				rows={cues}
				columns={VIDEO_CUE_COLUMNS}
				badgeKey="num"
				previewKey="shows"
				onRow={rowsOf("cues")}
			/>
		</>
	);
}
