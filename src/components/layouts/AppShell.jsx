import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Search,
  Plus,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  X,
} from "lucide-react";
import Navigation from "../common/Navigation.jsx";
import AddPdfModal from "../documents/AddPdfModal.jsx";
import ToastContainer from "../common/ToastContainer.jsx";
import { useApp } from "../../context/appContextValue.js";

function HeaderSearchForm({ initialValue }) {
  const [value, setValue] = useState(initialValue);
  const navigate = useNavigate();

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      navigate("/search");
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <form
      onSubmit={handleSearchSubmit}
      className="relative flex-1 max-w-md"
      role="search"
    >
      <Search
        size={15}
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search documents, tags, or notes..."
        aria-label="Global search"
        className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--accent)]"
      />
    </form>
  );
}

export default function AppShell({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const {
    isOnline,
    openUploadModal,
    pwaNeedRefresh,
    pwaOfflineReady,
    applyPwaUpdate,
    dismissPwaRefresh,
    dismissOfflineReady,
  } = useApp();

  const searchQueryFromUrl =
    location.pathname === "/search"
      ? new URLSearchParams(location.search).get("q") || ""
      : "";

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navigation
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-canvas)]/95 backdrop-blur-xs">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                aria-label="Open navigation menu"
              >
                <Menu size={18} />
              </button>
              <span className="font-serif text-xl font-semibold">
                Archive<span className="text-[var(--accent)]">.</span>
              </span>
            </div>

            <HeaderSearchForm
              key={
                location.pathname === "/search"
                  ? `search:${searchQueryFromUrl}`
                  : "global"
              }
              initialValue={searchQueryFromUrl}
            />

            <div className="flex items-center gap-2">
              {!isOnline && (
                <span className="hidden items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--warning)] sm:inline-flex">
                  <WifiOff size={13} />
                  Offline
                </span>
              )}

              <button
                type="button"
                onClick={() => openUploadModal()}
                className="btn-primary h-9 px-3 text-xs sm:hidden"
                aria-label="Add PDF"
              >
                <Plus size={15} />
                <span>Add</span>
              </button>
            </div>
          </div>

          {pwaNeedRefresh && (
            <div className="border-t border-[var(--border-default)] bg-[var(--accent-soft)] px-4 py-2 text-xs text-[var(--text-primary)] sm:px-6">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-medium">
                  <RefreshCw size={14} className="text-[var(--accent)]" />
                  A new version of Archive is ready. Reload to update offline assets.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={applyPwaUpdate}
                    className="rounded-md bg-[var(--accent)] px-2.5 py-1 font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    Update
                  </button>
                  <button
                    type="button"
                    onClick={dismissPwaRefresh}
                    className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-black/5"
                    aria-label="Dismiss update notification"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {pwaOfflineReady && !pwaNeedRefresh && (
            <div className="border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-xs text-[var(--text-secondary)] sm:px-6">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-medium text-[var(--success)]">
                  <CheckCircle2 size={14} />
                  Application assets cached for offline use.
                </span>
                <button
                  type="button"
                  onClick={dismissOfflineReady}
                  className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                  aria-label="Dismiss offline ready notice"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      <AddPdfModal />
      <ToastContainer />
    </div>
  );
}
