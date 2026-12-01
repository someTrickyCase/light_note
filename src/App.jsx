import { useEffect, useState } from "react";
import { I18nProvider, useT } from "./i18n/I18nProvider.jsx";
import {
	ProjectProvider,
	useProject,
	useProjectLoading,
} from "./state/ProjectProvider.jsx";
import { storage } from "./state/storage.js";
import { DEPARTMENTS } from "./state/model.js";
import { pushToast } from "./utils/toast.js";
import { useSpaceWarning } from "./utils/useSpaceWarning.js";

import { Toaster } from "./components/Toaster.jsx";
import { Tabs } from "./components/Tabs.jsx";
import { Topbar } from "./Topbar.jsx";

import { MetaSection } from "./editor/MetaSection.jsx";
import { TeamSection } from "./editor/TeamSection.jsx";
import { TimesSection } from "./editor/TimesSection.jsx";
import { PlotsSection } from "./editor/PlotsSection.jsx";
import { GallerySection } from "./editor/GallerySection.jsx";
import { FixturesSection } from "./editor/FixturesSection.jsx";
import { CuesSection } from "./editor/CuesSection.jsx";
import { CommentarySection } from "./editor/CommentarySection.jsx";
import { StaffSection } from "./editor/StaffSection.jsx";
import { VideoSetupSection } from "./editor/VideoSetupSection.jsx";
import { VideoCuesSection } from "./editor/VideoCuesSection.jsx";
import { DepartmentNotes } from "./editor/DepartmentNotes.jsx";
import { DepartmentEquipment } from "./editor/DepartmentEquipment.jsx";
import { SoundSection } from "./editor/SoundSection.jsx";
import { RiggingSetupSection } from "./editor/RiggingSetupSection.jsx";

import { DocumentView } from "./doc/DocumentView.jsx";

function GeneralEditor() {
	const { t } = useT();
	return (
		<>
			<h1 className="doc__title editor__heading">{t("editor.heading")}</h1>
			<MetaSection />
			<TeamSection />
		</>
	);
}

function LightingEditor() {
	const { t } = useT();
	return (
		<>
			<h1 className="doc__title editor__heading">{t("dept.lighting")}</h1>
			<TimesSection />
			<StaffSection />
			<PlotsSection />
			<GallerySection />
			<FixturesSection />
			<CuesSection />
			<CommentarySection />
		</>
	);
}

function VideoEditor() {
	const { t } = useT();
	return (
		<>
			<h1 className="doc__title editor__heading">{t("dept.video")}</h1>
			<VideoSetupSection />
			<DepartmentEquipment department="video" num="3" />
			<VideoCuesSection />
			<DepartmentNotes department="video" num="5" />
		</>
	);
}

function SoundEditor() {
	const { t } = useT();
	return (
		<>
			<h1 className="doc__title editor__heading">{t("dept.sound")}</h1>
			<SoundSection />
			<DepartmentNotes department="sound" num="7" />
		</>
	);
}

function RiggingEditor() {
	const { t } = useT();
	return (
		<>
			<h1 className="doc__title editor__heading">{t("dept.rigging")}</h1>
			<RiggingSetupSection />
			<DepartmentNotes department="rigging" num="7" />
		</>
	);
}

const GENERAL = "general";

const DEPARTMENT_EDITORS = {
	[GENERAL]: GeneralEditor,
	lighting: LightingEditor,
	video: VideoEditor,
	sound: SoundEditor,
	rigging: RiggingEditor,
};

function Editor() {
	const { t } = useT();
	const loading = useProjectLoading();
	const [chosenDepartment, setChosenDepartment] = useState(GENERAL);
	const { departmentsOff } = useProject();
	if (loading) {
		return <aside className="editor editor__loading">{t("app.loading")}</aside>;
	}
	const visible = [
		GENERAL,
		...DEPARTMENTS.filter((id) => !departmentsOff.includes(id)),
	];
	const department = visible.includes(chosenDepartment)
		? chosenDepartment
		: GENERAL;
	const DepartmentEditor = DEPARTMENT_EDITORS[department];
	const tabs = visible.map((id) => ({ id, label: t(`dept.${id}`) }));
	return (
		<aside className="editor">
			<Tabs
				label={t("dept.tabs")}
				idPrefix="dept"
				tabs={tabs}
				active={department}
				onChange={setChosenDepartment}
				className="editor__tabs"
			/>
			<div role="tabpanel" id={`dept-panel-${department}`} aria-labelledby={`dept-tab-${department}`}>
				<DepartmentEditor />
			</div>
		</aside>
	);
}

function Preview() {
	const { t, tn } = useT();
	const p = useProject();
	const loading = useProjectLoading();
	useSpaceWarning(p, t, tn);
	if (!p || loading) {
		return (
			<main className="preview-wrap">
				<div className="preview-frame preview-frame--loading">{t("app.loading")}</div>
			</main>
		);
	}
	return (
		<main className="preview-wrap">
			<div className="preview-frame">
				<div className="preview-frame__bar">
					<span className="u">{tn("app.frame.title", p.meta.showName)}</span>
				</div>
				<DocumentView project={p} />
			</div>
		</main>
	);
}

// Сообщение для тоста по ошибке storage (см. state/storage.js); kind: "quota" | "error" | "load"
function storageToast(tn, kind, error) {
	if (kind === "quota") {
		return { tone: "err", ttl: 0, msg: tn("storage.toast.quota") };
	}
	if (kind === "load") {
		return { tone: "err", ttl: 0, msg: tn("storage.toast.loadFailed", error.message || error) };
	}
	return { tone: "warn", msg: tn("storage.toast.error", error.message || error) };
}

function Shell() {
	const { tn } = useT();
	// ошибки storage → pushToast (переполнение, сбой записи или чтения)
	useEffect(() => {
		storage.setErrorHandler((kind, error) => pushToast(storageToast(tn, kind, error)));
		return () => storage.setErrorHandler(null);
	}, [tn]);

	return (
		<div className="app">
			<Topbar />
			<div className="work">
				<Editor />
				<Preview />
			</div>
			<Toaster />
		</div>
	);
}

export default function App() {
	return (
		<I18nProvider>
			<ProjectProvider>
				<Shell />
			</ProjectProvider>
		</I18nProvider>
	);
}
