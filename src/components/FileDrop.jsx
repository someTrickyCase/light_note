import { useRef, useState } from "react";
import { cn } from "./cn.js";
import { useT } from "../i18n/I18nProvider.jsx";
import { measureImage, readAsDataURL } from "../utils/files.js";
import { pushToast } from "../utils/toast.js";

const ELLIPSIS = String.fromCodePoint(0x20_26);
const UP_ARROW = String.fromCodePoint(0x21_91);
const ACTIVATION_KEYS = new Set(["Enter", " "]);

async function readImageUncompressed(file) {
  const source = await readAsDataURL(file);
  const { width, height } = await measureImage(source);
  return { name: file.name, src: source, width, height };
}

export function FileDrop({ onFiles, hint, multiple = true, children }) {
  const { t, tn } = useT();
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const openPicker = () => inputRef.current?.click();

  const handle = async (files) => {
    if (!files || files.length === 0) { return; }
    setBusy(true);
    try {
      const images = [...files].map((file) => readImageUncompressed(file));
      onFiles(await Promise.all(images));
    } catch (error) {
      pushToast({ tone: "err", msg: tn("drop.error", error.message || error) });
    } finally {
      setBusy(false);
    }
  };

  const onDragOver = (event) => {
    event.preventDefault();
    setDrag(true);
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDrag(false);
    handle(event.dataTransfer.files);
  };

  const onKeyDown = (event) => {
    if (ACTIVATION_KEYS.has(event.key)) {
      event.preventDefault();
      openPicker();
    }
  };

  return (
    <div
      className={cn("drop", drag && "is-drag")}
      onClick={openPicker}
      onDragOver={onDragOver}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      role="button"
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div className="drop__i" aria-hidden="true">
        {busy ? ELLIPSIS : UP_ARROW}
      </div>
      <div>{busy ? t("drop.busy") : (children || t("drop.default"))}</div>
      {hint ? <div className="field__hint drop__hint">{hint}</div> : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        hidden
        onChange={(event) => handle(event.target.files)}
      />
    </div>
  );
}
