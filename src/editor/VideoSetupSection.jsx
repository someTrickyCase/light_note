import { useT } from "../i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { DepartmentSetup } from "./DepartmentSetup.jsx";
import { CrewBlock } from "./StaffSection.jsx";

const CREW = { department: "video", list: "crew" };

export function VideoSetupSection() {
	const { t } = useT();
	const { crew } = useProject().departments.video;
	const dispatch = useDispatch();
	const onRow = (type, rest) =>
		dispatch({ type: `DEPT_ROW_${type}`, ...CREW, ...rest });
	return (
		<>
			<DepartmentSetup department="video" />
			<CrewBlock
				num="2"
				title={t("video.crew")}
				rows={crew}
				onRow={onRow}
			/>
		</>
	);
}
