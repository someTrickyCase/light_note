import { useT } from "../i18n/I18nProvider.jsx";
import { EQUIPMENT_COLUMNS } from "./equipmentColumns.js";
import { DocCrew } from "./DocStaff.jsx";
import { DocDepartmentSetup } from "./DocDepartmentSetup.jsx";
import { DocTable } from "./DocTable.jsx";

export function DocSound({ project }) {
	const { t } = useT();
	const { time, crew, equipment } = project.departments.sound;
	if (project.departmentsOff.includes("sound")) { return null; }
	return (
		<>
			<DocDepartmentSetup department="sound" time={time} />
			<DocCrew title={t("doc.section.sound.crew")} rows={crew} />
			<DocTable
				title={t("doc.section.sound.equipment")}
				prefix="sound.equipment"
				rows={equipment}
				columns={EQUIPMENT_COLUMNS}
			/>
		</>
	);
}
