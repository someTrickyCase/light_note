import { useT } from "../i18n/I18nProvider.jsx";
import { RIGGING_CUE_COLUMNS, SOFFIT_COLUMNS } from "./riggingColumns.js";
import { DocTable } from "./DocTable.jsx";
import { DocCrew } from "./DocStaff.jsx";
import { DocImageList } from "./DocImageList.jsx";
import { imageKey } from "../utils/imageKey.js";

export function DocRiggingSetup({ project }) {
	const { t } = useT();
	const {
		time, soffits, crew, plots, gallery, cues,
	} = project.departments.rigging;
	if (project.departmentsOff.includes("rigging")) { return null; }
	return (
		<>
			{time ? (
				<section className="doc__section">
					<h2 className="doc__h2">{t("doc.section.rigging.setup")}</h2>
					<div className="doc__times">
						<div className="doc__time">
							<div className="doc__time-l">{t("rigging.setup.time")}</div>
							<div className="doc__time-v">{time}</div>
						</div>
					</div>
				</section>
			) : null}
			<DocTable
				title={t("doc.section.rigging.soffits")}
				prefix="rigging.soffits"
				rows={soffits}
				columns={SOFFIT_COLUMNS}
			/>
			<DocCrew title={t("doc.section.rigging.crew")} rows={crew} />
			<DocImageList
				title={t("doc.section.rigging.plots")}
				group="rigging-plots"
				items={plots}
				refOf={(id) => imageKey.department("rigging", "plots", id)}
			/>
			<DocImageList
				title={t("doc.section.rigging.gallery")}
				group="rigging-gallery"
				items={gallery}
				refOf={(id) => imageKey.department("rigging", "gallery", id)}
				grid
			/>
			<DocTable
				title={t("doc.section.rigging.cues")}
				prefix="rigging.cues"
				rows={cues}
				columns={RIGGING_CUE_COLUMNS}
			/>
		</>
	);
}
