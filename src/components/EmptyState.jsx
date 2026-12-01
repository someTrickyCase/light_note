const MIDDLE_DOT = String.fromCodePoint(0xB7);

export function EmptyState({ glyph = MIDDLE_DOT, title, children, action }) {
  return (
    <div className="empty">
      <div className="empty__g">{glyph}</div>
      <div className="empty__t">{title}</div>
      {children ? <p className="empty__p">{children}</p> : null}
      {action}
    </div>
  );
}
