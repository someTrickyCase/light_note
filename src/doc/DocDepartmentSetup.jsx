import { useT } from "../i18n/I18nProvider.jsx";

export function DocDepartmentSetup({ department, time }) {
	const { t } = useT();
	if (!time) { return null; }
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{t(`doc.section.${department}.setup`)}</h2>
			<div className="doc__times">
				<div className="doc__time">
					<div className="doc__time-l">{t(`${department}.setup.time`)}</div>
					<div className="doc__time-v">{time}</div>
				</div>
			</div>
		</section>
	);
}
