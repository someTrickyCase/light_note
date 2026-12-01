import { cn } from "./cn.js";

const CHECK_MARK = String.fromCodePoint(0x27_13);
const ALERT_TONES = new Set(["err", "warn"]);

function toneIcon(tone) {
  if (tone === "ok") { return CHECK_MARK; }
  return ALERT_TONES.has(tone) ? "!" : "i";
}

export function Toast({ tone = "info", children }) {
  return (
    <div className={cn("toast", `toast--${tone}`)} role="status">
      <span className="toast__i">{toneIcon(tone)}</span>
      <div>{children}</div>
    </div>
  );
}
