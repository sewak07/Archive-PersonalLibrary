import { NavLink } from "react-router-dom";
import { Clock, BookOpen, ArrowRight, LoaderCircle } from "lucide-react";
import { useLiveQuery } from "../hooks/useLiveQuery.js";
import { getRecentlyOpenedDocuments } from "../services/readingProgressService.js";
import { formatDate, formatRelativeDate } from "../utils/formatters.js";
import EmptyState from "../components/common/EmptyState.jsx";

export default function RecentlyOpenedPage() {
  const { data: recentDocs, loading } = useLiveQuery(
    () => getRecentlyOpenedDocuments(),
    [],
    []
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-default)] pb-5">
        <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)]">
          Recently Opened
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Reading history ordered by most recently viewed, with saved page positions.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-secondary)]">
          <LoaderCircle size={20} className="mr-2.5 animate-spin" />
          <span className="text-sm">Loading reading history...</span>
        </div>
      ) : recentDocs.length > 0 ? (
        <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
          {recentDocs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--bg-subtle)]/50 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-[var(--accent)]">
                    {doc.category}
                  </span>
                  <span className="text-[var(--text-muted)]">•</span>
                  <span
                    className="text-[var(--text-muted)]"
                    title={formatDate(doc.lastOpenedAt, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  >
                    Opened {formatRelativeDate(doc.lastOpenedAt)}
                  </span>
                </div>

                <NavLink
                  to={`/reader/${doc.id}?page=${doc.currentPage}`}
                  className="mt-0.5 block truncate font-serif text-lg font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                >
                  {doc.title}
                </NavLink>

                <div className="mt-2.5 flex max-w-sm items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${doc.progressPercent}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-[var(--text-secondary)]">
                    p. {doc.currentPage}/{doc.totalPages > 0 ? doc.totalPages : "—"} (
                    {doc.progressPercent}%)
                  </span>
                </div>
              </div>

              <NavLink
                to={`/reader/${doc.id}?page=${doc.currentPage}`}
                className="btn-secondary shrink-0"
              >
                <BookOpen size={14} />
                Resume
                <ArrowRight size={14} />
              </NavLink>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Clock}
          title="No reading history"
          description="Documents appear here automatically once you open them in the reader."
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
