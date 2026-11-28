import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Field, Input, Textarea } from "../components/Field.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

const LINE_FIELDS = ["time", "crew", "server"];

export function VideoSetupSection() {
	const { t } = useT();
	const { setup } = useProject().departments.video;
	const dispatch = useDispatch();
	const set = (key) => (event) =>
		dispatch({ type: "VIDEO_SETUP", patch: { [key]: event.target.value } });

	return (
		<div className="editor__group">
			<GroupTitle num="1">{t("video.setup")}</GroupTitle>
			<div className="editor__stack">
				{LINE_FIELDS.map((key) => (
					<Field key={key} label={t(`video.setup.${key}`)}>
						<Input
							value={setup[key]}
							onChange={set(key)}
							placeholder={t(`video.setup.${key}.ph`)}
						/>
					</Field>
				))}
				<Field label={t("video.setup.notes")}>
					<Textarea
						value={setup.notes}
						onChange={set("notes")}
						placeholder={t("video.setup.notes.ph")}
						selectOnFocus={false}
					/>
				</Field>
			</div>
		</div>
	);
}
