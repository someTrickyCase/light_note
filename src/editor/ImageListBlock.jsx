import { useT } from "../i18n/I18nProvider.jsx";
import { IconButton } from "../components/Button.jsx";
import { FileDrop } from "../components/FileDrop.jsx";
import { Input } from "../components/Field.jsx";
import { GroupTitle } from "./GroupTitle.jsx";

const CROSS = String.fromCodePoint(0x27_15);

function ImageRow({ item, onRow }) {
	const { t } = useT();
	return (
		<div className="plot-uploader">
			<div className="doc__plot">
				<img src={item.src} alt={item.caption} />
			</div>
			<div className="plot-row">
				<Input
					value={item.caption}
					placeholder={t("gallery.caption.ph")}
					onChange={(event) => onRow("UPDATE", {
						id: item.id,
						patch: { caption: event.target.value },
					})}
				/>
				<IconButton
					label={t("common.delete")}
					onClick={() => onRow("DELETE", { id: item.id })}
				>
					{CROSS}
				</IconButton>
			</div>
		</div>
	);
}

export function ImageListBlock({ num, title, hint, items, onRow }) {
	return (
		<div className="editor__group">
			<GroupTitle num={num}>{title}</GroupTitle>
			<div className="editor__stack">
				{items.map((item) =>
					<ImageRow key={item.id} item={item} onRow={onRow} />)}
				<FileDrop
					hint={hint}
					onFiles={(files) => onRow("IMAGES_ADD", {
						sources: files.map((file) => file.src),
					})}
				/>
			</div>
		</div>
	);
}
