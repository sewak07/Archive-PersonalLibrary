import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppContext } from "./appContextValue.js";
import {
  DEFAULT_SETTINGS,
  getAllSettings,
  saveSettings,
} from "../services/settingsService.js";

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [defaultUploadCategory, setDefaultUploadCategory] = useState("Learning");

  const [toasts, setToasts] = useState([]);
  const [pwaNeedRefresh, setPwaNeedRefresh] = useState(false);
  const [pwaOfflineReady, setPwaOfflineReady] = useState(false);

  // Load persisted settings from IndexedDB
  useEffect(() => {
    let active = true;
    getAllSettings()
      .then((loaded) => {
        if (active) {
          setSettings(loaded);
          setSettingsLoaded(true);
        }
      })
      .catch(() => {
        if (active) setSettingsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Apply light / dark / system theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function applyTheme() {
      const resolved =
        settings.theme === "system"
          ? media.matches
            ? "dark"
            : "light"
          : settings.theme;
      root.classList.toggle("dark", resolved === "dark");

      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute(
          "content",
          resolved === "dark" ? "#161513" : "#FAF8F4"
        );
      }
    }

    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [settings.theme]);

  // Monitor online / offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Listen for PWA lifecycle events from main.jsx
  useEffect(() => {
    const onNeedRefresh = () => setPwaNeedRefresh(true);
    const onOfflineReady = () => setPwaOfflineReady(true);

    window.addEventListener("pwa:need-refresh", onNeedRefresh);
    window.addEventListener("pwa:offline-ready", onOfflineReady);
    return () => {
      window.removeEventListener("pwa:need-refresh", onNeedRefresh);
      window.removeEventListener("pwa:offline-ready", onOfflineReady);
    };
  }, []);

  const updateSettings = useCallback(async (partial) => {
    const next = await saveSettings(partial);
    setSettings(next);
    return next;
  }, []);

  const openUploadModal = useCallback((category = "Learning") => {
    setDefaultUploadCategory(category || "Learning");
    setUploadModalOpen(true);
  }, []);

  const closeUploadModal = useCallback(() => {
    setUploadModalOpen(false);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description = "", type = "info", duration = 4200 }) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, type }]);
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const applyPwaUpdate = useCallback(() => {
    if (typeof window.__applyPwaUpdate === "function") {
      window.__applyPwaUpdate(true);
    }
    setPwaNeedRefresh(false);
  }, []);

  const value = useMemo(
    () => ({
      settings,
      settingsLoaded,
      updateSettings,
      isOnline,
      uploadModalOpen,
      defaultUploadCategory,
      openUploadModal,
      closeUploadModal,
      toasts,
      showToast,
      dismissToast,
      pwaNeedRefresh,
      pwaOfflineReady,
      applyPwaUpdate,
      dismissPwaRefresh: () => setPwaNeedRefresh(false),
      dismissOfflineReady: () => setPwaOfflineReady(false),
    }),
    [
      settings,
      settingsLoaded,
      updateSettings,
      isOnline,
      uploadModalOpen,
      defaultUploadCategory,
      openUploadModal,
      closeUploadModal,
      toasts,
      showToast,
      dismissToast,
      pwaNeedRefresh,
      pwaOfflineReady,
      applyPwaUpdate,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
