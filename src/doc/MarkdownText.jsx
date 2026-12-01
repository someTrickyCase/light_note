import { renderMarkdown } from "./markdown.js";

export function MarkdownText({ source }) {
  return (
    <div
      className="doc__commentary"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(source) }}
    />
  );
}
