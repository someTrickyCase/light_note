import { useState } from "react";
import { useT } from "./i18n/I18nProvider.jsx";
import { DEPARTMENTS } from "./state/model.js";
import { hasDepartmentContent } from "./doc/departmentContent.js";
import { ChoiceDialog } from "./components/ChoiceDialog.jsx";
import { exportDocument } from "./utils/exportHtml.jsx";

const departmentsOn = (project) =>
	DEPARTMENTS.filter((id) => !project.departmentsOff.includes(id));

function printOnly(departments) {
	const root = document.documentElement;
	root.dataset.printOff = DEPARTMENTS
		.filter((id) => !departments.includes(id)).join(" ");
	globalThis.addEventListener("afterprint", () => {
		delete root.dataset.printOff;
	}, { once: true });
	globalThis.print();
}

export function useOutputDialog(project, exportOptions) {
	const [mode, setMode] = useState(null);
	const [chosen, setChosen] = useState([]);
	const open = (nextMode) => {
		setChosen(departmentsOn(project)
			.filter((id) => hasDepartmentContent(project, id)));
		setMode(nextMode);
	};
	const toggle = (id) => setChosen((list) => (list.includes(id)
		? list.filter((item) => item !== id)
		: [...list, id]));
	const run = () => {
		setMode(null);
		if (mode === "print") {
			printOnly(chosen);
		} else {
			exportDocument(project, { ...exportOptions, departments: chosen });
		}
	};
	return {
		mode, chosen, open, toggle, run, cancel: () => setMode(null),
		available: departmentsOn(project),
	};
}

export function OutputDialog({ output }) {
	const { t } = useT();
	const {
		mode, chosen, toggle, run, cancel, available,
	} = output;
	const shown = mode ?? "print";
	return (
		<ChoiceDialog
			open={mode !== null}
			className="output-dialog"
			title={t(`output.title.${shown}`)}
			cancelLabel={t("common.cancel")}
			onCancel={cancel}
			choices={[{
				label: t(`output.${shown}`),
				variant: "primary",
				onSelect: run,
				disabled: chosen.length === 0,
			}]}
		>
			<p>{t("output.hint")}</p>
			<div className="output-dialog__list">
				{available.map((id) => (
					<label key={id} className="output-dialog__item">
						<input
							type="checkbox"
							checked={chosen.includes(id)}
							onChange={() => toggle(id)}
						/>
						{t(`dept.${id}`)}
					</label>
				))}
			</div>
		</ChoiceDialog>
	);
}
