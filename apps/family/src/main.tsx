import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { CompanionPreviewScreen } from "./companions/CompanionPreviewScreen";
import "./styles.css";

// Service Worker 只预缓存应用外壳，图片/伙伴/汉字等大素材在空闲时后台预热，
// 这样首次访问几秒内就能被 SW 接管、断网也能打开。
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage({ type: "CACHE_MEDIA" }))
    .catch(() => undefined);
}

const companionPreview = import.meta.env.DEV && new URLSearchParams(window.location.search).get("companion-preview") === "1";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      {companionPreview ? <CompanionPreviewScreen /> : <App />}
    </ErrorBoundary>
  </React.StrictMode>
);
