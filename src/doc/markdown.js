import { escapeHtml } from "../utils/files.js";

const SAFE_LINK = /^(https?:|mailto:|#|\/\/)/i;
const LINK_ATTRIBUTES = 'target="_blank" rel="noopener noreferrer"';

function renderLink(match, txt, url) {
  const safe = SAFE_LINK.test(url) ? url : "#";
  return `<a href="${escapeHtml(safe)}" ${LINK_ATTRIBUTES}>${txt}</a>`;
}

function mdInline(s) {
  const escapedFirst = escapeHtml(s);
  return escapedFirst
    .replaceAll(/`([^`]+)`/g, "<code>$1</code>")
    .replaceAll(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replaceAll(/_([^_]+)_/g, "<em>$1</em>")
    .replaceAll(/\[([^\]]+)\]\(([^)\s]+)\)/g, renderLink);
}

const BLOCK_RE = {
  heading: /^(#{1,3})\s+(.+)$/,
  quote:   /^>\s+(.+)$/,
  ul:      /^-\s+(.+)$/,
  ol:      /^\d+\.\s+(.+)$/,
};
const isAnyBlockPrefix = (s) =>
  BLOCK_RE.heading.test(s) || BLOCK_RE.quote.test(s) ||
  BLOCK_RE.ul.test(s)      || BLOCK_RE.ol.test(s);

function collectWhile(lines, start, test, map = (line) => line) {
  const items = [];
  let index = start;
  while (index < lines.length && test(lines[index])) {
    items.push(map(lines[index]));
    index++;
  }
  return { items, next: index };
}

const listItems = (items) =>
  items.map((x) => `<li>${mdInline(x)}</li>`).join("");

const MULTILINE_BLOCKS = [
  {
    re: BLOCK_RE.quote,
    render: (items) => `<blockquote>${mdInline(items.join(" "))}</blockquote>`,
  },
  { re: BLOCK_RE.ul, render: (items) => `<ul>${listItems(items)}</ul>` },
  { re: BLOCK_RE.ol, render: (items) => `<ol>${listItems(items)}</ol>` },
];

const isParagraphLine = (line) =>
  Boolean(line.trim()) && !isAnyBlockPrefix(line);

function renderBlock(lines, index) {
  const line = lines[index];

  const h = line.match(BLOCK_RE.heading);
  if (h) {
    const tag = `h${h[1].length}`;
    return { html: `<${tag}>${mdInline(h[2])}</${tag}>`, next: index + 1 };
  }

  const block = MULTILINE_BLOCKS.find(({ re }) => re.test(line));
  if (block) {
    const blockText = (l) => l.replace(block.re, "$1");
    const run = collectWhile(lines, index, (l) => block.re.test(l), blockText);
    return { html: block.render(run.items), next: run.next };
  }

  const { items, next } = collectWhile(lines, index, isParagraphLine);
  return { html: `<p>${mdInline(items.join(" "))}</p>`, next };
}

export function renderMarkdown(source) {
  if (!source) { return ""; }
  const lines = String(source).replaceAll(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let index = 0;
  while (index < lines.length) {
    if (lines[index].trim()) {
      const { html, next } = renderBlock(lines, index);
      blocks.push(html);
      index = next;
    } else {
      index++;
    }
  }
  return blocks.join("\n");
}
