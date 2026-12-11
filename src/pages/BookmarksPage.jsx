import { useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Bookmark,
  FileText,
  Trash2,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { useLiveQuery } from "../hooks/useLiveQuery.js";
import {
  getAllBookmarksWithDocuments,
  removeBookmark,
} from "../services/bookmarkService.js";
import { formatDate } from "../utils/formatters.js";
import { useApp } from "../context/appContextValue.js";
import EmptyState from "../components/common/EmptyState.jsx";

export default function BookmarksPage() {
  const { showToast } = useApp();
  const [filter, setFilter] = useState("all"); // "all" | "documents" | "pages"

  const { data: bookmarks, loading } = useLiveQuery(
    () => getAllBookmarksWithDocuments(),
    [],
    []
  );

  const filtered = useMemo(() => {
    if (filter === "documents") {
      return bookmarks.filter((b) => (b.pageNumber ?? 0) === 0);
    }
    if (filter === "pages") {
      return bookmarks.filter((b) => (b.pageNumber ?? 0) > 0);
    }
    return bookmarks;
  }, [bookmarks, filter]);

  async function handleRemove(bm) {
    try {
      await removeBookmark(bm.id);
      showToast({
        type: "success",
        title: "Bookmark removed",
        description:
          bm.pageNumber > 0
            ? `${bm.document.title} (Page ${bm.pageNumber})`
            : bm.document.title,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Failed to remove bookmark",
        description: err?.message || "",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-default)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)]">
            Bookmarks
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Saved documents and specific pages marked for quick reference.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter bookmarks"
          className="inline-flex w-fit rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5"
        >
          {[
            { id: "all", label: "All" },
            { id: "documents", label: "Documents" },
            { id: "pages", label: "Pages" },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-secondary)]">
          <LoaderCircle size={20} className="mr-2.5 animate-spin" />
          <span className="text-sm">Loading bookmarks...</span>
        </div>
      ) : filtered.length > 0 ? (
        <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
          {filtered.map((bm) => {
            const isPage = (bm.pageNumber ?? 0) > 0;
            const targetUrl = isPage
              ? `/reader/${bm.pdfId}?page=${bm.pageNumber}`
              : `/reader/${bm.pdfId}`;

            return (
              <div
                key={bm.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-subtle)]/50 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--accent)]">
                    {isPage ? (
                      <Bookmark size={16} className="fill-current" />
                    ) : (
                      <FileText size={16} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-[var(--accent)]">
                        {bm.document.category}
                      </span>
                      <span className="text-[var(--text-muted)]">•</span>
                      <span className="text-[var(--text-secondary)]">
                        {isPage ? `Page ${bm.pageNumber}` : "Document"}
                      </span>
                      <span className="text-[var(--text-muted)]">•</span>
                      <span className="tabular-nums text-[var(--text-muted)]">
                        {formatDate(bm.createdAt)}
                      </span>
                    </div>

                    <NavLink
                      to={targetUrl}
                      className="mt-0.5 block truncate font-serif text-base font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                    >
                      {bm.document.title}
                    </NavLink>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  <NavLink
                    to={targetUrl}
                    className="btn-secondary h-8 px-3 text-xs"
                  >
                    {isPage ? `Page ${bm.pageNumber}` : "Open"}
                    <ArrowRight size={13} />
                  </NavLink>

                  <button
                    type="button"
                    onClick={() => handleRemove(bm)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[var(--danger)] dark:hover:border-red-900/50 dark:hover:bg-red-950/30"
                    title="Remove bookmark"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks yet"
          description="Bookmark documents in the library or specific pages inside the PDF reader."
          action={
            <NavLink to="/documents" className="btn-primary">
              Browse Documents
            </NavLink>
          }
        />
      )}
    </div>
  );
}
