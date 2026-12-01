import { useT } from "../i18n/I18nProvider.jsx";

const EMPTY_MARK = String.fromCodePoint(0x20_14);

function orEmptyMark(value) {
	const mark = <span style={{ color: "var(--c-soft)" }}>{EMPTY_MARK}</span>;
	return value || mark;
}

export function DocCues({ project }) {
	const { t } = useT();
	const cues = project.cues;
	if (cues.length === 0) { return null; }
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{t("doc.section.cues")}</h2>
			<div className="tbl-wrap">
				<table className="tbl">
					<thead>
						<tr>
							<th className="doc__col-num">{t("cues.col.num")}</th>
							<th className="doc__col-name">{t("cues.col.name")}</th>
							<th>{t("cues.col.info")}</th>
							<th className="doc__col-cmd">{t("cues.col.cmd")}</th>
							<th className="doc__col-trigger">
								{t("cues.col.trigger")}
							</th>
						</tr>
					</thead>
					<tbody>
						{cues.map((c) => (
							<tr key={c.id}>
								<td>
									<span style={{ fontFamily: "var(--ff-mono)" }}>{c.num}</span>
								</td>
								<td>{orEmptyMark(c.name)}</td>
								<td>{orEmptyMark(c.info)}</td>
								<td
									style={{ fontFamily: "var(--ff-mono)", fontSize: "var(--fs-xs)" }}
								>
									{orEmptyMark(c.cmd)}
								</td>
								<td>{orEmptyMark(c.trigger)}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	);
}
