import { DocHeader } from "./DocHeader.jsx";
import { DocTimes } from "./DocTimes.jsx";
import { DocStaff } from "./DocStaff.jsx";
import { DocPlots } from "./DocPlots.jsx";
import { DocGallery } from "./DocGallery.jsx";
import { DocFixtures } from "./DocFixtures.jsx";
import { DocCues } from "./DocCues.jsx";
import { DocCommentary } from "./DocCommentary.jsx";
import { DocVideoSetup } from "./DocVideoSetup.jsx";
import { DocVideoCues } from "./DocVideoCues.jsx";
import { DocDepartmentEquipment } from "./DocDepartmentEquipment.jsx";
import { DocDepartmentNotes } from "./DocDepartmentNotes.jsx";
import { DocSound } from "./DocSound.jsx";
import { DocRiggingSetup } from "./DocRiggingSetup.jsx";
import { DocFooter } from "./DocFooter.jsx";

export function DocumentView({ project }) {
  return (
    <article className="doc">
      <DocHeader project={project} />
      <section className="doc__section"><DocTimes project={project} /></section>
      <DocStaff project={project} />
      <DocPlots project={project} />
      <DocGallery project={project} />
      <DocFixtures project={project} />
      <DocCues project={project} />
      <DocCommentary project={project} />
      <DocVideoSetup project={project} />
      <DocDepartmentEquipment project={project} department="video" />
      <DocVideoCues project={project} />
      <DocDepartmentNotes project={project} department="video" />
      <DocSound project={project} />
      <DocDepartmentNotes project={project} department="sound" />
      <DocRiggingSetup project={project} />
      <DocDepartmentNotes project={project} department="rigging" />
      <DocFooter project={project} />
    </article>
  );
}
