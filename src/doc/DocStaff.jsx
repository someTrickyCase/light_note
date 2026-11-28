import { useT } from "../i18n/I18nProvider.jsx";

export const crewTotal = (rows) =>
	rows.reduce((sum, row) => sum + (Number(row.qty) || 0), 0);

export function DocCrew({ title, rows }) {
	const { t } = useT();
	const list = rows.filter((row) => row.role);
	if (list.length === 0) { return null; }
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{title}</h2>
			<table className="doc__table">
				<thead>
					<tr>
						<th>{t("doc.times.staff.role")}</th>
						<th className="doc__num">{t("doc.times.staff.qty")}</th>
					</tr>
				</thead>
				<tbody>
					{list.map((row) => (
						<tr key={row.id}>
							<td>{row.role}</td>
							<td className="doc__num">{row.qty}</td>
						</tr>
					))}
				</tbody>
				<tfoot>
					<tr>
						<td>{t("doc.times.staff.total")}</td>
						<td className="doc__num">{crewTotal(list)}</td>
					</tr>
				</tfoot>
			</table>
		</section>
	);
}

export function DocStaff({ project }) {
	const { t } = useT();
	return <DocCrew title={t("doc.times.staff")} rows={project.times.staff} />;
}
