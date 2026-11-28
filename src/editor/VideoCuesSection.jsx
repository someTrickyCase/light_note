import { useDispatch, useProject } from "../state/ProjectProvider.jsx";
import { VIDEO_CUE_COLUMNS } from "../doc/videoColumns.js";
import { TableBlock } from "./TableBlock.jsx";

export function VideoCuesSection() {
	const { cues } = useProject().departments.video;
	const dispatch = useDispatch();
	const onRow = (type, rest) =>
		dispatch({ type: `VIDEO_ROW_${type}`, list: "cues", ...rest });
	return (
		<TableBlock
			num="2"
			prefix="video.cues"
			rows={cues}
			columns={VIDEO_CUE_COLUMNS}
			badgeKey="num"
			previewKey="shows"
			onRow={onRow}
		/>
	);
}
