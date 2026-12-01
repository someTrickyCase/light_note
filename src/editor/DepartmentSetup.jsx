import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { Field, Input } from "../components/Field.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

export function DepartmentSetup({ department }) {
	const { t } = useT();
	const { time } = useProject().departments[department];
	const dispatch = useDispatch();
	return (
		<div className="editor__group">
			<GroupTitle num="1">{t(`${department}.setup`)}</GroupTitle>
			<Field label={t(`${department}.setup.time`)}>
				<Input
					value={time}
					onChange={(event) => dispatch({
						type: "DEPT_TIME", department, value: event.target.value,
					})}
					placeholder={t(`${department}.setup.time.ph`)}
				/>
			</Field>
		</div>
	);
}
