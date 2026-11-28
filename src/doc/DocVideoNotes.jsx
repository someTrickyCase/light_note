import { useT } from "../i18n/I18nProvider.jsx";
import { MarkdownText } from "./DocCommentary.jsx";

export function DocVideoNotes({ project }) {
	const { t } = useT();
	const { notes } = project.departments.video;
	if (!notes || project.departmentsOff.includes("video")) { return null; }
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{t("doc.section.video.notes")}</h2>
			<MarkdownText source={notes} />
		</section>
	);
}
