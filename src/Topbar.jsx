import { useRef, useState } from "react";
import { useT } from "./i18n/I18nProvider.jsx";
import { useDispatch, useProject } from "./state/ProjectProvider.jsx";
import { DEPARTMENTS, emptyProject, isEmptyProject } from "./state/model.js";
import { pushToast } from "./utils/toast.js";
import { exportDocument } from "./utils/exportHtml.jsx";
import { ProjectFileError, readProjectFromHTML } from "./utils/projectFile.js";
import { isHtmlFile, useHtmlDrop } from "./utils/useHtmlDrop.js";
import { FONTS, THEMES, useAppearance } from "./utils/appearance.js";
import { LOCALE_NAMES, SUPPORTED_LOCALES } from "./i18n/dict.js";
import { ChoiceDialog } from "./components/ChoiceDialog.jsx";
import { Menu } from "./components/Menu.jsx";
import { OutputDialog, useOutputDialog } from "./OutputDialog.jsx";

const MIDDLE_DOT = String.fromCodePoint(0xB7);
const STATUS_SEPARATOR = ` ${MIDDLE_DOT}`;

const isLastOn = (departmentsOff, id) =>
	!departmentsOff.includes(id)
	&& departmentsOff.length === DEPARTMENTS.length - 1;

function openErrorMessage(tn, error) {
	if (error instanceof ProjectFileError) {
		return tn(`open.error.${error.code}`);
	}
	return tn("open.error.failed", error.message || String(error));
}

function radioItems(ids, labelOf, selected, select) {
	return ids.map((id) => ({
		label: labelOf(id),
		checked: selected === id,
		onSelect: () => select(id),
	}));
}

function useProjectReplace(exportOptionsLikeApp) {
	const { tn } = useT();
	const current = useProject();
	const dispatch = useDispatch();
	const [pending, setPending] = useState(null);

	const apply = ({ project, fileName }) => {
		setPending(null);
		dispatch({ type: "REPLACE", project });
		if (fileName) { pushToast({ tone: "ok", msg: tn("open.ok", fileName) }); }
	};
	const request = (next) => {
		if (isEmptyProject(current)) { apply(next); } else { setPending(next); }
	};
	const openFile = async (file) => {
		const pickedAnyFileFilter = !isHtmlFile(file);
		if (pickedAnyFileFilter) {
			pushToast({ tone: "err", msg: tn("open.error.notHtml") });
			return;
		}
		try {
			const project = await readProjectFromHTML(await file.text());
			request({ project, fileName: file.name });
		} catch (error) {
			pushToast({ tone: "err", ttl: 0, msg: openErrorMessage(tn, error) });
		}
	};
	const saveThenApply = async () => {
		await exportDocument(current, exportOptionsLikeApp);
		apply(pending);
	};
	const cancel = () => setPending(null);
	return { current, pending, request, openFile, apply, saveThenApply, cancel };
}

export function Topbar() {
	const { t, tn, locale, setLocale } = useT();
	const inputRef = useRef(null);
	const { theme, font, setTheme, setFont } = useAppearance();
	const dispatch = useDispatch();
	const exportOptions = { locale, font, theme };
	const {
		current,
		pending,
		request,
		openFile,
		apply,
		saveThenApply,
		cancel,
	} = useProjectReplace(exportOptions);
	const output = useOutputDialog(current, exportOptions);

	useHtmlDrop((file) => {
		if (file) {
			openFile(file);
		} else {
			pushToast({ tone: "err", msg: t("open.error.notHtml") });
		}
	});

	const currentName = current.meta.showName || t("replace.unnamed");
	const newProject = () => request({ project: emptyProject(), fileName: null });
	const menuItems = [
		{ id: "import", label: t("menu.import"), items: [
			{ label: t("menu.new"), onSelect: newProject },
			{ label: t("menu.open"), onSelect: () => inputRef.current.click() },
		] },
		{ id: "export", label: t("menu.exportGroup"), items: [
			{
				label: t("menu.export"),
				onSelect: () => output.open("export"),
			},
			{ label: t("menu.print"), onSelect: () => output.open("print") },
		] },
		{ separator: true, id: "sep-departments" },
		{ heading: t("menu.departments"), id: "h-departments" },
		...DEPARTMENTS.map((id) => ({
			id: `dept-${id}`,
			label: t(`dept.${id}`),
			checkbox: true,
			checked: !current.departmentsOff.includes(id),
			disabled: isLastOn(current.departmentsOff, id),
			onSelect: () => dispatch({ type: "DEPT_TOGGLE", id }),
		})),
		{ separator: true, id: "sep-appearance" },
		{ id: "theme", label: t("menu.theme"), items: radioItems(
			THEMES, (id) => t(`appearance.theme.${id}`), theme, setTheme
		) },
		{ id: "font", label: t("menu.font"), items: radioItems(
			FONTS, (id) => t(`appearance.font.${id}`), font, setFont
		) },
		{ id: "language", label: t("menu.language"), items: radioItems(
			SUPPORTED_LOCALES, (id) => LOCALE_NAMES[id], locale, setLocale
		) },
	];
	const showStatus = current.meta.showName
		? tn("app.status.show", current.meta.showName)
		: t("app.status.unsaved");

	const letSameFileBePickedAgain = () => { inputRef.current.value = ""; };
	const onPickFile = (event) => {
		const [file] = event.target.files;
		letSameFileBePickedAgain();
		if (file) { openFile(file); }
	};

	return (
		<header className="topbar">
			<div className="topbar__logo">
				{t("app.logo.left")}<b>{MIDDLE_DOT}</b>{t("app.logo.right")}
			</div>
			<span className="topbar__sep" />
			<span className="topbar__meta">{t("app.tagline")}</span>
			<span className="topbar__sep" />
			<span className="topbar__meta">
				{showStatus}{STATUS_SEPARATOR}{" "}
				{t("app.status.saved")}
			</span>
			<div className="topbar__spacer" />
			<div className="topbar__actions">
				<Menu label={t("menu.main")} items={menuItems} />
			</div>
			<input
				ref={inputRef}
				type="file"
				accept=".html,.htm,text/html"
				hidden
				aria-label={t("menu.open")}
				onChange={onPickFile}
			/>
			<ChoiceDialog
				open={pending !== null}
				title={t("replace.title")}
				cancelLabel={t("common.cancel")}
				onCancel={cancel}
				choices={[
					{
						label: t("replace.save"),
						variant: "primary",
						onSelect: saveThenApply,
					},
					{
						label: t("replace.discard"),
						variant: "danger",
						onSelect: () => apply(pending),
					},
				]}
			>
				<p>
					{pending?.fileName
						? tn("replace.text.open", pending.fileName, currentName)
						: tn("replace.text.new", currentName)}
				</p>
			</ChoiceDialog>
			<OutputDialog output={output} />
		</header>
	);
}
