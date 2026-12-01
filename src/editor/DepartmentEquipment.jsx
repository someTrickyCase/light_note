import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { EQUIPMENT_COLUMNS } from "../doc/equipmentColumns.js";
import { TableBlock } from "./TableBlock.jsx";

export function DepartmentEquipment({ department, num }) {
	const { equipment } = useProject().departments[department];
	const dispatch = useDispatch();
	return (
		<TableBlock
			num={num}
			prefix="equipment"
			rows={equipment}
			columns={EQUIPMENT_COLUMNS}
			badgeKey="qty"
			previewKey="device"
			onRow={(type, rest) => dispatch({
				type: `DEPT_ROW_${type}`, department, list: "equipment", ...rest,
			})}
		/>
	);
}
