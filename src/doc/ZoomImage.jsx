import { useT } from "../i18n/I18nProvider.jsx";

function zoomLabel(t, title) {
  return title ? `${t("common.zoom")}: ${title}` : t("common.zoom");
}

export function ZoomImage({ src, alt, title, caption, imageRef, onOpen }) {
  const { t } = useT();
  return (
    <button
      type="button"
      className="doc__zoom"
      data-title={title}
      data-caption={caption}
      aria-label={zoomLabel(t, title)}
      onClick={onOpen}
    >
      <img src={src} alt={alt} data-ln-ref={imageRef} />
    </button>
  );
}
