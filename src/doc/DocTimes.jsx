import { useT } from "../i18n/I18nProvider.jsx";

const EMPTY_MARK = String.fromCodePoint(0x20_14);

export function DocTimes({ project }) {
	const { t } = useT();
	const { times, meta } = project;
	return (
		<div className="doc__times">
			<div className="doc__time">
				<div className="doc__time-l">{t("doc.times.installation")}</div>
				<div className="doc__time-v">{times.installation || EMPTY_MARK}</div>
				<div className="doc__time-note">{t("times.installation.note")}</div>
			</div>
			<div className="doc__time">
				<div className="doc__time-l">{t("doc.times.focus")}</div>
				<div className="doc__time-v">{times.focus || EMPTY_MARK}</div>
				<div className="doc__time-note">{t("times.focus.note")}</div>
			</div>
			<div className="doc__time">
				<div className="doc__time-l">{t("meta.console")}</div>
				<div className="doc__time-v">{meta.console || EMPTY_MARK}</div>
			</div>
		</div>
	);
}
