import { useT } from "../i18n/I18nProvider.jsx";
import { MarkdownText } from "./DocCommentary.jsx";

export function DocDepartmentNotes({ project, department }) {
	const { t } = useT();
	const { notes } = project.departments[department];
	if (!notes || project.departmentsOff.includes(department)) { return null; }
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{t(`doc.section.${department}.notes`)}</h2>
			<MarkdownText source={notes} />
		</section>
	);
}
