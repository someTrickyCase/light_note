import { useT } from "../i18n/I18nProvider.jsx";
import { hasDepartmentContent } from "./departmentContent.js";

const ALWAYS_SHOWN = "lighting";

function isShown(project, id) {
	if (project.departmentsOff.includes(id)) { return false; }
	return id === ALWAYS_SHOWN || hasDepartmentContent(project, id);
}

export function DocDepartment({ project, id, children }) {
	const { t } = useT();
	if (!isShown(project, id)) { return null; }
	return (
		<div className="doc__dept" data-dept={id}>
			<h2 className="doc__dept-title">{t(`dept.${id}`)}</h2>
			{children}
		</div>
	);
}
