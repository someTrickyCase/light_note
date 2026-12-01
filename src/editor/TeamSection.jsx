import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { TEAM_COLUMNS } from "../doc/teamColumns.js";
import { TableBlock } from "./TableBlock.jsx";

export function TeamSection() {
	const { team } = useProject().meta;
	const dispatch = useDispatch();
	return (
		<TableBlock
			num="2"
			prefix="team"
			rows={team}
			columns={TEAM_COLUMNS}
			badgeKey="role"
			previewKey="name"
			onRow={(type, rest) => dispatch({ type: `TEAM_${type}`, ...rest })}
		/>
	);
}
