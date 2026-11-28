import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { MarkdownEditor } from "./CommentarySection.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

export function DepartmentNotes({ department, num }) {
	const { t } = useT();
	const { notes } = useProject().departments[department];
	const dispatch = useDispatch();
	return (
		<div className="editor__group">
			<GroupTitle num={num}>{t(`${department}.notes`)}</GroupTitle>
			<MarkdownEditor
				value={notes}
				onChange={(value) =>
					dispatch({ type: "DEPT_NOTES", department, value })}
				placeholder={t(`${department}.notes.ph`)}
				rows={6}
			/>
		</div>
	);
}
