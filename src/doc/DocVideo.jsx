import { useT } from "../i18n/I18nProvider.jsx";
import { VIDEO_CUE_COLUMNS } from "./videoColumns.js";
import { DocCrew } from "./DocStaff.jsx";
import { DocDepartmentSetup } from "./DocDepartmentSetup.jsx";
import { DocDepartmentEquipment } from "./DocDepartmentEquipment.jsx";
import { DocTable } from "./DocTable.jsx";
import { DocImageList } from "./DocImageList.jsx";
import { imageKey } from "../utils/imageKey.js";

export function DocVideo({ project }) {
	const { t } = useT();
	const {
		time, crew, plots, gallery, cues,
	} = project.departments.video;
	if (project.departmentsOff.includes("video")) { return null; }
	return (
		<>
			<DocDepartmentSetup department="video" time={time} />
			<DocCrew title={t("doc.section.video.crew")} rows={crew} />
			<DocDepartmentEquipment project={project} department="video" />
			<DocImageList
				title={t("doc.section.video.plots")}
				group="video-plots"
				items={plots}
				refOf={(id) => imageKey.department("video", "plots", id)}
			/>
			<DocImageList
				title={t("doc.section.video.gallery")}
				group="video-gallery"
				items={gallery}
				refOf={(id) => imageKey.department("video", "gallery", id)}
				grid
			/>
			<DocTable
				title={t("doc.section.video.cues")}
				prefix="video.cues"
				rows={cues}
				columns={VIDEO_CUE_COLUMNS}
			/>
		</>
	);
}
