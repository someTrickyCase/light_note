import { useT } from "../i18n/I18nProvider.jsx";
import { MarkdownText } from "./DocCommentary.jsx";

const TILES = ["time", "crew", "server"];
const EM_DASH = 0x20_14;
const EMPTY_VALUE = String.fromCodePoint(EM_DASH);

function SourceLocation({ source }) {
	const { t } = useT();
	return (
		<p className="doc__source">
			<span className="doc__source-l">{t("video.setup.source")}</span>
			<span>{source}</span>
		</p>
	);
}

export function DocVideoSetup({ project }) {
	const { t } = useT();
	const { setup } = project.departments.video;
	const isOff = project.departmentsOff.includes("video");
	const isEmpty = Object.values(setup).every((value) => value === "");
	if (isOff || isEmpty) { return null; }
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{t("doc.section.video.setup")}</h2>
			<div className="doc__times">
				{TILES.map((key) => (
					<div className="doc__time" key={key}>
						<div className="doc__time-l">{t(`video.setup.${key}`)}</div>
						<div className="doc__time-v">{setup[key] || EMPTY_VALUE}</div>
					</div>
				))}
			</div>
			{setup.source ? <SourceLocation source={setup.source} /> : null}
			{setup.notes
				? <MarkdownText source={setup.notes} className="doc__note" />
				: null}
		</section>
	);
}
