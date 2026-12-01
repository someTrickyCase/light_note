import { useT } from "../i18n/I18nProvider.jsx";
import { SOUND_CUE_COLUMNS } from "./soundColumns.js";
import { DocCrew } from "./DocStaff.jsx";
import { DocDepartmentSetup } from "./DocDepartmentSetup.jsx";
import { DocDepartmentEquipment } from "./DocDepartmentEquipment.jsx";
import { DocTable } from "./DocTable.jsx";
import { DocImageList } from "./DocImageList.jsx";
import { imageKey } from "../utils/imageKey.js";

export function DocSound({ project }) {
	const { t } = useT();
	const {
		time, crew, plots, gallery, cues,
	} = project.departments.sound;
	if (project.departmentsOff.includes("sound")) { return null; }
	return (
		<>
			<DocDepartmentSetup department="sound" time={time} />
			<DocCrew title={t("doc.section.sound.crew")} rows={crew} />
			<DocDepartmentEquipment project={project} department="sound" />
			<DocImageList
				title={t("doc.section.sound.plots")}
				group="sound-plots"
				items={plots}
				refOf={(id) => imageKey.department("sound", "plots", id)}
			/>
			<DocImageList
				title={t("doc.section.sound.gallery")}
				group="sound-gallery"
				items={gallery}
				refOf={(id) => imageKey.department("sound", "gallery", id)}
				grid
			/>
			<DocTable
				title={t("doc.section.sound.cues")}
				prefix="sound.cues"
				rows={cues}
				columns={SOUND_CUE_COLUMNS}
			/>
		</>
	);
}
