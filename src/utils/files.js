export function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

export function measureImage(dataURL) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener("load", () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight }));
    img.addEventListener("error", () =>
      reject(new Error("image decode failed")));
    img.src = dataURL;
  });
}

const HTML_ESCAPES = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
};

export function escapeHtml(s) {
  return String(s).replaceAll(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}
