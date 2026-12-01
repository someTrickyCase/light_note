import { useT } from "../i18n/I18nProvider.jsx";
import { MarkdownText } from "./MarkdownText.jsx";

export function DocCommentary({ project }) {
  const { t } = useT();
  if (!project.commentary) { return null; }
  return (
    <section className="doc__section">
      <h2 className="doc__h2">{t("doc.section.commentary")}</h2>
      <MarkdownText source={project.commentary} />
    </section>
  );
}
