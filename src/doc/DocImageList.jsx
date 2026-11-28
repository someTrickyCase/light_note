import { useState } from "react";
import { Lightbox } from "../components/Lightbox.jsx";
import { ZoomImage } from "./ZoomImage.jsx";

export function DocImageList({ title, group, items, refOf }) {
	const [index, setIndex] = useState(null);
	const shown = items.filter((item) => item.src);
	if (shown.length === 0) { return null; }
	const slides = shown.map((item) =>
		({ src: item.src, title: item.caption, caption: "" }));
	return (
		<section className="doc__section" data-zoom-group={group}>
			<h2 className="doc__h2">{title}</h2>
			{shown.map((item, itemIndex) => (
				<figure key={item.id} className="doc__plot">
					<ZoomImage
						src={item.src}
						alt={item.caption}
						title={item.caption}
						caption=""
						imageRef={refOf(item.id)}
						onOpen={() => setIndex(itemIndex)}
					/>
					<figcaption className="doc__plot-cap">{item.caption}</figcaption>
				</figure>
			))}
			<Lightbox
				items={slides}
				index={index}
				onIndex={setIndex}
				onClose={() => setIndex(null)}
			/>
		</section>
	);
}
