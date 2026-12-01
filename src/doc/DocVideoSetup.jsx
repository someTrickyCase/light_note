import { useT } from "../i18n/I18nProvider.jsx";
import { DocCrew } from "./DocStaff.jsx";
import { DocDepartmentSetup } from "./DocDepartmentSetup.jsx";

export function DocVideoSetup({ project }) {
	const { t } = useT();
	const { time, crew } = project.departments.video;
	if (project.departmentsOff.includes("video")) { return null; }
	return (
		<>
			<DocDepartmentSetup department="video" time={time} />
			<DocCrew title={t("doc.section.video.crew")} rows={crew} />
		</>
	);
}
