import { useT } from "../i18n/I18nProvider.jsx";
import { EQUIPMENT_COLUMNS } from "./equipmentColumns.js";
import { DocTable } from "./DocTable.jsx";

export function DocDepartmentEquipment({ project, department }) {
	const { t } = useT();
	if (project.departmentsOff.includes(department)) { return null; }
	return (
		<DocTable
			title={t(`doc.section.${department}.equipment`)}
			prefix="equipment"
			rows={project.departments[department].equipment}
			columns={EQUIPMENT_COLUMNS}
		/>
	);
}
