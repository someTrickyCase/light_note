import { Fragment, useRef } from "react";
import { useT } from "../i18n/I18nProvider.jsx";
import { Textarea } from "../components/Field.jsx";

const glyph = (codePoint) => String.fromCodePoint(codePoint);
const BULLET = glyph(0x20_22);
const CLOSING_QUOTE = glyph(0x20_1D);
const LINK_ARROW = glyph(0x21_97);

const FORMATS = [
  { key: "bold", before: "**", after: "**", wrap: "b" },
  { key: "italic", before: "_", after: "_", wrap: "i", sepAfter: true },
  { key: "h3", before: "\n### ", after: "" },
  { key: "ul", before: "\n- ", after: "", glyph: BULLET },
  {
    key: "quote",
    before: "\n> ",
    after: "",
    glyph: CLOSING_QUOTE,
    sepAfter: true,
  },
  { key: "link", before: "[", after: "](https://)", glyph: LINK_ARROW },
  { key: "code", before: "`", after: "`", inToolbar: false },
];

const isHintOnly = (format) => format.inToolbar === false;
const TOOLBAR_FORMATS = FORMATS.filter((format) => !isHintOnly(format));

function ToolbarLabel({ format }) {
  const { t } = useT();
  if (format.glyph) { return format.glyph; }
  const label = t(`md.${format.key}.label`);
  if (format.wrap === "b") { return <b>{label}</b>; }
  if (format.wrap === "i") { return <i>{label}</i>; }
  return label;
}

function selectAfterRender(textarea, from, length) {
  requestAnimationFrame(() => {
    if (!textarea) { return; }
    textarea.focus();
    textarea.setSelectionRange(from, from + length);
  });
}

function MarkdownToolbar({ value, onChange, textareaRef }) {
  const { t } = useT();
  const apply = ({ before, after, key }) => {
    const ta = textareaRef.current;
    const start = ta ? ta.selectionStart : value.length;
    const end = ta ? ta.selectionEnd : value.length;
    const selected = value.slice(start, end) || t(`md.${key}.ph`);
    const next =
      value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    selectAfterRender(ta, start + before.length, selected.length);
  };
  return (
    <div className="md-toolbar" role="toolbar" aria-label={t("md.toolbar")}>
      {TOOLBAR_FORMATS.map((format) => (
        <Fragment key={format.key}>
          <button
            type="button"
            className="md-toolbar__btn"
            title={t(`md.${format.key}.title`)}
            onClick={() => apply(format)}
          >
            <ToolbarLabel format={format} />
          </button>
          {format.sepAfter ? <span className="md-toolbar__sep" /> : null}
        </Fragment>
      ))}
    </div>
  );
}

function MarkdownHint() {
  const { t } = useT();
  const example = (format) =>
    `${format.before}${t(`md.${format.key}.ph`)}${format.after}`.trim();
  return (
    <div className="field__hint field__hint--top">
      {t("md.hint")}{" "}
      {FORMATS.map((format, index) => (
        <Fragment key={format.key}>
          {index > 0 ? ", " : null}
          <code>{example(format)}</code>
        </Fragment>
      ))}
    </div>
  );
}

export function MarkdownEditor({ value, onChange, placeholder, rows = 10 }) {
  const ref = useRef(null);
  return (
    <>
      <MarkdownToolbar value={value} onChange={onChange} textareaRef={ref} />
      <Textarea
        ref={ref}
        className="md-textarea--with-toolbar"
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
      <MarkdownHint />
    </>
  );
}
