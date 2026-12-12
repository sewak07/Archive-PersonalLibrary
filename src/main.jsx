import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";

import "@fontsource-variable/inter/wght.css";
import "./index.css";
import App from "./App.jsx";
import { AppProvider } from "./context/AppContext.jsx";

window.__pwaState = {
  offlineReady: false,
  needRefresh: false,
};

let lastUpdateCheck = 0;

const updateSW = registerSW({
  immediate: true,
  onOfflineReady() {
    window.__pwaState.offlineReady = true;
    window.dispatchEvent(new CustomEvent("pwa:offline-ready"));
  },
  onNeedRefresh() {
    window.__pwaState.needRefresh = true;
    window.dispatchEvent(new CustomEvent("pwa:need-refresh"));
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    const safeUpdateCheck = () => {
      if (!navigator.onLine) return;
      const now = Date.now();
      if (now - lastUpdateCheck < 5 * 60 * 1000) return;
      lastUpdateCheck = now;
      registration.update().catch(() => {});
    };

    // Periodically check for newly deployed versions when running as an installed app
    setInterval(safeUpdateCheck, 60 * 60 * 1000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        safeUpdateCheck();
      }
    });
  },
});

window.__applyPwaUpdate = updateSW;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>
);
