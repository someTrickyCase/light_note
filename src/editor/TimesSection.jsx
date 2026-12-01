import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Field, Input } from "../components/Field.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

export function TimesSection() {
	const { t } = useT();
	const p = useProject();
	const d = useDispatch();
	const set = (patch) => d({ type: "TIMES", patch });
	const setMeta = (patch) => d({ type: "META", patch });

	return (
		<div className="editor__group">
			<GroupTitle num="1">{t("lighting.setup")}</GroupTitle>
			<div className="editor__stack">
				<Field label={t("meta.console")}>
					<Input
						value={p.meta.console}
						onChange={(event) => setMeta({ console: event.target.value })}
						placeholder={t("meta.console.ph")}
					/>
				</Field>
				<Field
					label={t("times.installation")}
					hint={t("times.installation.note")}
				>
					<Input
						value={p.times.installation}
						onChange={(event) => set({ installation: event.target.value })}
						placeholder={t("times.installation.ph")}
					/>
				</Field>
				<Field label={t("times.focus")} hint={t("times.focus.note")}>
					<Input
						value={p.times.focus}
						onChange={(event) => set({ focus: event.target.value })}
						placeholder={t("times.focus.ph")}
					/>
				</Field>
			</div>
		</div>
	);
}
