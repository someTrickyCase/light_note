import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { VIDEO_CUE_COLUMNS } from "../doc/videoColumns.js";
import { TableBlock } from "./TableBlock.jsx";

const CUES = { department: "video", list: "cues" };

export function VideoCuesSection() {
	const { cues } = useProject().departments.video;
	const dispatch = useDispatch();
	const onRow = (type, rest) =>
		dispatch({ type: `DEPT_ROW_${type}`, ...CUES, ...rest });
	return (
		<TableBlock
			num="4"
			prefix="video.cues"
			rows={cues}
			columns={VIDEO_CUE_COLUMNS}
			badgeKey="num"
			previewKey="shows"
			onRow={onRow}
		/>
	);
}
