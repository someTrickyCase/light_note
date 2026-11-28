import { useT } from "../i18n/I18nProvider.jsx";
import { VIDEO_CUE_COLUMNS } from "./videoColumns.js";
import { DocTable } from "./DocTable.jsx";

export function DocVideoCues({ project }) {
	const { t } = useT();
	if (project.departmentsOff.includes("video")) { return null; }
	return (
		<DocTable
			title={t("doc.section.video.cues")}
			prefix="video.cues"
			rows={project.departments.video.cues}
			columns={VIDEO_CUE_COLUMNS}
		/>
	);
}
