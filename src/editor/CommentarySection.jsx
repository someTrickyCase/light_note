import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { GroupTitle } from "./GroupTitle.jsx";
import { MarkdownEditor } from "./MarkdownEditor.jsx";

export function CommentarySection() {
  const { t } = useT();
  const p = useProject();
  const d = useDispatch();
  const update = (value) => d({ type: "COMMENTARY", value });

  return (
    <div className="editor__group">
      <GroupTitle num="6">{t("editor.commentary")}</GroupTitle>
      <MarkdownEditor
        value={p.commentary}
        onChange={update}
        placeholder={t("commentary.ph")}
      />
    </div>
  );
}
