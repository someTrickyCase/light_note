import { DocHeader } from "./DocHeader.jsx";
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
      <DocLighting project={project} />
      <DocVideo project={project} />
      <DocDepartmentNotes project={project} department="video" />
      <DocSound project={project} />
      <DocDepartmentNotes project={project} department="sound" />
      <DocRiggingSetup project={project} />
      <DocDepartmentNotes project={project} department="rigging" />
      <DocFooter project={project} />
    </article>
  );
}
