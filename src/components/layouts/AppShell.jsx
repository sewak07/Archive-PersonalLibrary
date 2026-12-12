import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Search,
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
      className="relative min-w-0 max-w-md flex-1"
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
        placeholder="Search library..."
        aria-label="Global search"
        className="h-9 w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] pr-3 pl-9 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-primary)] focus:outline-none"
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
        <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-canvas)]">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex shrink-0 items-center gap-2.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                aria-label="Open navigation menu"
              >
                <Menu size={17} />
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/dashboard";
                }}
                className="text-[15px] font-semibold tracking-tight"
                title="Go to dashboard"
              >
                Archive
              </button>
            </div>

            <HeaderSearchForm
              key={
                location.pathname === "/search"
                  ? `search:${searchQueryFromUrl}`
                  : "global"
              }
              initialValue={searchQueryFromUrl}
            />

            <div className="flex shrink-0 items-center gap-2">
              {!isOnline && (
                <span className="hidden items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--warning)] sm:inline-flex">
                  <WifiOff size={12} />
                  Offline
                </span>
              )}
            </div>
          </div>

          {pwaNeedRefresh && (
            <div className="border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 text-xs text-[var(--text-primary)] sm:px-6">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-medium">
                  <RefreshCw size={13} className="text-[var(--text-secondary)]" />
                  A new version is ready. Reload to update offline assets.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={applyPwaUpdate}
                    className="rounded-md bg-[var(--accent)] px-2.5 py-1 font-medium text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)]"
                  >
                    Update
                  </button>
                  <button
                    type="button"
                    onClick={dismissPwaRefresh}
                    className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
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
