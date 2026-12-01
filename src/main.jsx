import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/index.css";
import { applySaved } from "./utils/appearance.js";

function collectInlinedCssForExport() {
  return [...document.querySelectorAll("style")]
    .map((s) => s.textContent || "")
    .join("\n");
}

globalThis.__INJECTED_CSS__ = collectInlinedCssForExport();

applySaved();

createRoot(document.querySelector("#root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
