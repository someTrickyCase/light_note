import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Field, Input } from "../components/Field.jsx";
import { MarkdownEditor } from "./CommentarySection.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

const LINE_FIELDS = ["time", "crew", "server", "source"];

export function VideoSetupSection() {
	const { t } = useT();
	const { setup } = useProject().departments.video;
	const dispatch = useDispatch();
	const setText = (key) => (value) =>
		dispatch({ type: "VIDEO_SETUP", patch: { [key]: value } });

	return (
		<div className="editor__group">
			<GroupTitle num="1">{t("video.setup")}</GroupTitle>
			<div className="editor__stack">
				{LINE_FIELDS.map((key) => (
					<Field key={key} label={t(`video.setup.${key}`)}>
						<Input
							value={setup[key]}
							onChange={(event) => setText(key)(event.target.value)}
							placeholder={t(`video.setup.${key}.ph`)}
						/>
					</Field>
				))}
				<Field label={t("video.setup.notes")}>
					<MarkdownEditor
						value={setup.notes}
						onChange={setText("notes")}
						placeholder={t("video.setup.notes.ph")}
						rows={4}
					/>
				</Field>
			</div>
		</div>
	);
}
