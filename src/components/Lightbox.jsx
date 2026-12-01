import { useEffect, useRef } from "react";
import { useT } from "../i18n/I18nProvider.jsx";

export const SWIPE_PX = 50;

const CROSS_MARK = String.fromCodePoint(0x27_15);
const PREV_ANGLE = String.fromCodePoint(0x20_39);
const NEXT_ANGLE = String.fromCodePoint(0x20_3A);
const STEP_BY_ARROW_KEY = { ArrowLeft: -1, ArrowRight: 1 };
const EMPTY_ITEM_WHILE_CLOSED = { src: undefined, title: "", caption: "" };

function swipeStepOf(distanceX) {
  return distanceX < 0 ? 1 : -1;
}

function useSwipe(onSwipe) {
  const startXRef = useRef(null);
  const swipedRef = useRef(false);
  return {
    onPointerDown: (event) => {
      startXRef.current = event.clientX;
      swipedRef.current = false;
    },
    onPointerUp: (event) => {
      if (startXRef.current === null) { return; }
      const distanceX = event.clientX - startXRef.current;
      startXRef.current = null;
      if (Math.abs(distanceX) > SWIPE_PX) {
        swipedRef.current = true;
        onSwipe(swipeStepOf(distanceX));
      }
    },
    consumeSwipe: () => {
      const swiped = swipedRef.current;
      swipedRef.current = false;
      return swiped;
    },
  };
}

function closeThroughOwnerOnEscape(dialog, onClose) {
  const onCancel = (event) => {
    event.preventDefault();
    onClose();
  };
  dialog.addEventListener("cancel", onCancel);
  return () => dialog.removeEventListener("cancel", onCancel);
}

export function Lightbox({ items, index, onIndex, onClose }) {
  const { t, tn } = useT();
  const ref = useRef(null);
  const count = items.length;
  const canPage = count > 1;
  const isOpen = index !== null && index >= 0 && index < count;
  const item = isOpen ? items[index] : EMPTY_ITEM_WHILE_CLOSED;
  const go = (step) => onIndex((index + step + count) % count);
  const { onPointerDown, onPointerUp, consumeSwipe } = useSwipe((step) => {
    if (canPage) { go(step); }
  });

  useEffect(() => {
    const dialog = ref.current;
    if (isOpen && !dialog.open) { dialog.showModal(); }
    if (!isOpen && dialog.open) { dialog.close(); }
  }, [isOpen]);

  useEffect(
    () => closeThroughOwnerOnEscape(ref.current, onClose),
    [onClose]
  );

  const onKeyDown = (event) => {
    const step = STEP_BY_ARROW_KEY[event.key];
    if (canPage && step) {
      event.preventDefault();
      go(step);
    }
  };

  const onBackdropClick = (event) => {
    const isBackdrop = event.target === event.currentTarget;
    if (!consumeSwipe() && isBackdrop) { onClose(); }
  };

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={item.title || t("common.zoom")}
      onClick={onBackdropClick}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
    >
      <button
        type="button"
        className="lightbox__close"
        onClick={onClose}
        aria-label={t("common.close")}
      >{CROSS_MARK}</button>
      <button
        type="button"
        className="lightbox__nav lightbox__nav--prev"
        hidden={!canPage}
        onClick={() => go(-1)}
        aria-label={t("lightbox.prev")}
      >{PREV_ANGLE}</button>
      <button
        type="button"
        className="lightbox__nav lightbox__nav--next"
        hidden={!canPage}
        onClick={() => go(1)}
        aria-label={t("lightbox.next")}
      >{NEXT_ANGLE}</button>
      <img className="lightbox__img" src={item.src} alt={item.title} />
      <div className="lightbox__cap">
        <span className="lightbox__count">
          {isOpen && canPage ? tn("lightbox.count", index + 1, count) : ""}
        </span>
        <span className="lightbox__title">{item.title}</span>
        <span className="lightbox__caption">{item.caption}</span>
      </div>
    </dialog>
  );
}
