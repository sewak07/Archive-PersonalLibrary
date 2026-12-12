import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppContext } from "./appContextValue.js";
import {
  DEFAULT_SETTINGS,
  getAllSettings,
  saveSettings,
} from "../services/settingsService.js";

function checkStandaloneMode() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches === true ||
    window.navigator?.standalone === true
  );
}

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [defaultUploadCategory, setDefaultUploadCategory] = useState("Learning");

  const [toasts, setToasts] = useState([]);
  const [pwaNeedRefresh, setPwaNeedRefresh] = useState(() =>
    Boolean(window.__pwaState?.needRefresh)
  );
  const [pwaOfflineReady, setPwaOfflineReady] = useState(() =>
    Boolean(window.__pwaState?.offlineReady)
  );

  const deferredPromptRef = useRef(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(checkStandaloneMode);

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
          resolved === "dark" ? "#09090b" : "#f7f7f8"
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

  // Listen for native PWA installation prompt & standalone mode changes
  useEffect(() => {
    const standaloneMedia = window.matchMedia?.("(display-mode: standalone)");

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      deferredPromptRef.current = e;
      if (!checkStandaloneMode()) {
        setCanInstall(true);
      }
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanInstall(false);
      setIsInstalled(true);
    };

    const handleDisplayModeChange = (e) => {
      if (e.matches) {
        setIsInstalled(true);
        setCanInstall(false);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    standaloneMedia?.addEventListener?.("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      standaloneMedia?.removeEventListener?.("change", handleDisplayModeChange);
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

  const promptInstall = useCallback(async () => {
    const promptEvent = deferredPromptRef.current;
    if (!promptEvent) return "unavailable";

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      deferredPromptRef.current = null;
      setCanInstall(false);
      if (choice?.outcome === "accepted") {
        setIsInstalled(true);
        showToast({
          type: "success",
          title: "Installing Archive",
          description: "Archive is being added to your device.",
        });
        return "accepted";
      }
      return "dismissed";
    } catch {
      return "error";
    }
  }, [showToast]);

  const applyPwaUpdate = useCallback(() => {
    if (typeof window.__applyPwaUpdate === "function") {
      window.__applyPwaUpdate(true);
    }
    if (window.__pwaState) {
      window.__pwaState.needRefresh = false;
    }
    setPwaNeedRefresh(false);
  }, []);

  const checkForUpdates = useCallback(async () => {
    if (!navigator.onLine) {
      showToast({
        type: "info",
        title: "You are offline",
        description: "Connect to the internet to check for app updates.",
      });
      return "offline";
    }
    if (!("serviceWorker" in navigator)) {
      return "unsupported";
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return "no-registration";
      await reg.update();
      if (reg.waiting) {
        if (window.__pwaState) window.__pwaState.needRefresh = true;
        setPwaNeedRefresh(true);
        return "update-available";
      }
      showToast({
        type: "success",
        title: "You are up to date",
        description: "Archive is running the latest version.",
      });
      return "up-to-date";
    } catch {
      return "error";
    }
  }, [showToast]);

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
      canInstall,
      isInstalled,
      promptInstall,
      pwaNeedRefresh,
      pwaOfflineReady,
      applyPwaUpdate,
      checkForUpdates,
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
      canInstall,
      isInstalled,
      promptInstall,
      pwaNeedRefresh,
      pwaOfflineReady,
      applyPwaUpdate,
      checkForUpdates,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
