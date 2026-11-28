import { useT } from "../i18n/I18nProvider.jsx";

export function DocTable({ title, prefix, rows, columns }) {
	const { t } = useT();
	const shown = columns.filter((column) =>
		rows.some((row) => row[column.key] !== ""));
	if (shown.length === 0) { return null; }
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{title}</h2>
			<div className="tbl-wrap">
				<table className="tbl">
					<thead>
						<tr>
							{shown.map((column) => (
								<th key={column.key}>{t(`${prefix}.col.${column.key}`)}</th>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<tr key={row.id}>
								{shown.map((column) => (
									<td key={column.key}>{row[column.key]}</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</section>
	);
}
