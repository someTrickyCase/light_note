import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { DepartmentSetup } from "./DepartmentSetup.jsx";
import { CrewBlock } from "./StaffSection.jsx";

export function SoundSection() {
	const { t } = useT();
	const { crew } = useProject().departments.sound;
	const dispatch = useDispatch();
	return (
		<>
			<DepartmentSetup department="sound" />
			<CrewBlock
				num="2"
				title={t("sound.crew")}
				rows={crew}
				onRow={(type, rest) => dispatch({
					type: `DEPT_ROW_${type}`, department: "sound", list: "crew", ...rest,
				})}
			/>
		</>
	);
}
