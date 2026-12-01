import { useEffect, useState } from "react";
import { Button } from "./Button.jsx";

const DISARM_AFTER_MS = 3000;

export function ConfirmButton({ onConfirm, confirmLabel, children, ...rest }) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const disarmTimer = armed
      ? setTimeout(() => setArmed(false), DISARM_AFTER_MS)
      : null;
    return () => clearTimeout(disarmTimer);
  }, [armed]);

  const onClick = () => {
    if (armed) {
      setArmed(false);
      onConfirm();
    } else {
      setArmed(true);
    }
  };

  return (
    <Button
      {...rest}
      variant={armed ? "danger" : rest.variant}
      onClick={onClick}
      aria-live="polite"
    >
      {armed ? confirmLabel : children}
    </Button>
  );
}
