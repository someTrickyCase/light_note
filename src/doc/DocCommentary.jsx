import { useT } from "../i18n/I18nProvider.jsx";
import { renderMarkdown } from "./markdown.js";

export function MarkdownText({ source, className = "" }) {
  return (
    <div
      className={`doc__commentary ${className}`.trim()}
      // eslint-disable-next-line react/no-danger -- renderMarkdown escapes input
      dangerouslySetInnerHTML={{ __html: renderMarkdown(source) }}
    />
  );
}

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
