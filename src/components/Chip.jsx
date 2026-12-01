import { cn } from "./cn.js";

export function Chip({
  active,
  disabled,
  onClick,
  children,
  className,
  ...rest
}) {
  const classes = cn(
    "chip",
    active && "is-on",
    disabled && "is-disabled",
    className
  );
  const isStatic = !onClick;
  if (isStatic) {
    return <span className={classes} {...rest}>{children}</span>;
  }
  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={Boolean(active)}
      {...rest}
    >
      {children}
    </button>
  );
}
