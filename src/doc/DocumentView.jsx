import { DocHeader } from "./DocHeader.jsx";
import { DocDepartment } from "./DocDepartment.jsx";
import { DocLighting } from "./DocLighting.jsx";
import { DocVideo } from "./DocVideo.jsx";
import { DocDepartmentNotes } from "./DocDepartmentNotes.jsx";
import { DocSound } from "./DocSound.jsx";
import { DocRiggingSetup } from "./DocRiggingSetup.jsx";
import { DocFooter } from "./DocFooter.jsx";

export function DocumentView({ project }) {
  return (
    <article className="doc">
      <DocHeader project={project} />
      <DocDepartment project={project} id="lighting">
        <DocLighting project={project} />
      </DocDepartment>
      <DocDepartment project={project} id="video">
        <DocVideo project={project} />
        <DocDepartmentNotes project={project} department="video" />
      </DocDepartment>
      <DocDepartment project={project} id="sound">
        <DocSound project={project} />
        <DocDepartmentNotes project={project} department="sound" />
      </DocDepartment>
      <DocDepartment project={project} id="rigging">
        <DocRiggingSetup project={project} />
        <DocDepartmentNotes project={project} department="rigging" />
      </DocDepartment>
      <DocFooter project={project} />
    </article>
  );
}
