import { useT } from "../i18n/I18nProvider.jsx";
import { DocCrew } from "./DocStaff.jsx";
import { DocDepartmentSetup } from "./DocDepartmentSetup.jsx";

export function DocSound({ project }) {
	const { t } = useT();
	const { time, crew } = project.departments.sound;
	if (project.departmentsOff.includes("sound")) { return null; }
	return (
		<>
			<DocDepartmentSetup department="sound" time={time} />
			<DocCrew title={t("doc.section.sound.crew")} rows={crew} />
		</>
	);
}
