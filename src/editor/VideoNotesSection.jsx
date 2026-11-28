import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { MarkdownEditor } from "./CommentarySection.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

export function VideoNotesSection() {
	const { t } = useT();
	const { notes } = useProject().departments.video;
	const dispatch = useDispatch();
	return (
		<div className="editor__group">
			<GroupTitle num="3">{t("video.notes")}</GroupTitle>
			<MarkdownEditor
				value={notes}
				onChange={(value) => dispatch({ type: "VIDEO_NOTES", value })}
				placeholder={t("video.notes.ph")}
				rows={6}
			/>
		</div>
	);
}
