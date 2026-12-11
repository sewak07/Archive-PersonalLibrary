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
      className="relative flex-1 max-w-xl"
      role="search"
    >
      <Search
        size={16}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#938e84]"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search PDFs, authors, tags, or notes..."
        aria-label="Global search"
        className="w-full rounded-xl border border-[#e5e0d5] bg-white py-2 pr-4 pl-10 text-sm text-[#26241f] placeholder-[#938e84] outline-none transition focus:border-[#a65e3b] dark:border-[#312e29] dark:bg-[#201e1b] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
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
    <div className="flex min-h-screen w-full bg-[#faf8f4] text-[#26241f] dark:bg-[#161513] dark:text-[#efeae2]">
      <Navigation
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 border-b border-[#eae6dd] bg-[#faf8f4]/90 backdrop-blur-md dark:border-[#2d2a25] dark:bg-[#161513]/90">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex rounded-xl border border-[#eae6dd] bg-white p-2 text-[#68645c] transition hover:bg-[#f3efe7] lg:hidden dark:border-[#312e29] dark:bg-[#201e1b] dark:text-[#b5afa4]"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>
              <span className="font-serif text-xl font-semibold lg:hidden">
                Archive
                <span className="text-[#a65e3b] dark:text-[#c8764f]">.</span>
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
                <span className="hidden items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 sm:inline-flex dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                  <WifiOff size={14} />
                  Offline Ready
                </span>
              )}

              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#a65e3b] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#8d4d2f] sm:hidden dark:bg-[#c8764f]"
                aria-label="Add PDF"
              >
                <Plus size={16} />
                <span>Add</span>
              </button>
            </div>
          </div>

          {pwaNeedRefresh && (
            <div className="border-t border-[#eae6dd] bg-[#f4ebe3] px-4 py-2.5 text-xs text-[#26241f] sm:px-6 dark:border-[#312e29] dark:bg-[#2a211b] dark:text-[#efeae2]">
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-medium">
                  <RefreshCw
                    size={14}
                    className="text-[#a65e3b] dark:text-[#c8764f]"
                  />
                  A new version of Archive is available. Reload to update offline assets.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={applyPwaUpdate}
                    className="rounded-lg bg-[#a65e3b] px-3 py-1 font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f]"
                  >
                    Update Now
                  </button>
                  <button
                    type="button"
                    onClick={dismissPwaRefresh}
                    className="rounded-lg p-1 text-[#68645c] hover:bg-black/5 dark:text-[#b5afa4]"
                    aria-label="Dismiss update notification"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {pwaOfflineReady && !pwaNeedRefresh && (
            <div className="border-t border-[#eae6dd] bg-emerald-50/90 px-4 py-2 text-xs text-emerald-900 sm:px-6 dark:border-[#312e29] dark:bg-emerald-950/40 dark:text-emerald-200">
              <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 size={14} />
                  Archive is cached and ready to work offline.
                </span>
                <button
                  type="button"
                  onClick={dismissOfflineReady}
                  className="rounded-lg p-1 hover:bg-black/5"
                  aria-label="Dismiss offline ready notice"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      <AddPdfModal />
      <ToastContainer />
    </div>
  );
}
