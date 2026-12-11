import { NavLink } from "react-router-dom";
import {
  BookOpen,
  ArrowRight,
  Bookmark,
  Plus,
  Library,
  FileText,
  LoaderCircle,
} from "lucide-react";
import { useLiveQuery } from "../../hooks/useLiveQuery.js";
import {
  getCategoryStats,
  getDocumentsWithLibraryState,
} from "../../services/documentService.js";
import { getRecentlyOpenedDocuments } from "../../services/readingProgressService.js";
import { formatDate, formatFileSize } from "../../utils/formatters.js";
import { useApp } from "../../context/appContextValue.js";
import { useCoverImageUrl } from "../../hooks/useCoverImageUrl.js";
import EmptyState from "../common/EmptyState.jsx";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function BookCoverHeader({ doc }) {
  const coverUrl = useCoverImageUrl(
    doc.id,
    Boolean(doc.hasCover),
    doc.coverUpdatedAt
  );

  return (
    <div className="flex aspect-[16/9] w-full items-center justify-center overflow-hidden border-b border-[var(--border-default)] bg-[var(--bg-subtle)]">
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={`${doc.title} cover`}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-12 w-10 flex-col items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)]">
          <FileText size={18} strokeWidth={1.6} className="text-[var(--accent)]" />
          <span className="mt-0.5 text-[8px] font-semibold tracking-wider text-[var(--text-muted)]">
            PDF
          </span>
        </div>
      )}
    </div>
  );
}

function RecentRowThumb({ doc }) {
  const coverUrl = useCoverImageUrl(
    doc.id,
    Boolean(doc.hasCover),
    doc.coverUpdatedAt
  );

  return (
    <div className="flex h-11 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)]">
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={`${doc.title} cover`}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <FileText size={16} strokeWidth={1.6} className="text-[var(--accent)]" />
      )}
    </div>
  );
}

export default function Overview() {
  const { openUploadModal } = useApp();

  const { data: overviewData, loading } = useLiveQuery(
    async () => {
      const [stats, recentRead, allDocs] = await Promise.all([
        getCategoryStats(),
        getRecentlyOpenedDocuments(3),
        getDocumentsWithLibraryState(),
      ]);

      return {
        stats,
        recentRead,
        recentlyAdded: allDocs.slice(0, 5),
      };
    },
    [],
    {
      stats: { total: 0, Learning: 0, Academic: 0, Casual: 0 },
      recentRead: [],
      recentlyAdded: [],
    }
  );

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const { stats, recentRead, recentlyAdded } = overviewData;

  const summaryItems = [
    { label: "Total documents", value: stats.total, to: "/documents" },
    { label: "Learning", value: stats.Learning, to: "/learning" },
    { label: "Academic", value: stats.Academic, to: "/academic" },
    { label: "Casual", value: stats.Casual, to: "/casual" },
  ];

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-[var(--border-default)] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">{today}</p>
          <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {getGreeting()}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Your offline PDF library, reading progress, and study notes on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openUploadModal()}
            className="btn-primary"
          >
            <Plus size={16} />
            Add PDF
          </button>
          <NavLink to="/documents" className="btn-secondary">
            <Library size={15} className="text-[var(--text-secondary)]" />
            Library
          </NavLink>
          <NavLink to="/bookmarks" className="btn-secondary">
            <Bookmark size={15} className="text-[var(--text-secondary)]" />
            Bookmarks
          </NavLink>
        </div>
      </section>

      {/* Unified Collection Summary Bar */}
      <section aria-label="Library statistics">
        <div className="surface-card grid grid-cols-2 divide-y divide-[var(--border-default)] overflow-hidden sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {summaryItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className="group flex flex-col justify-between px-5 py-4 transition-colors hover:bg-[var(--bg-subtle)]/60"
            >
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {item.label}
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-serif text-2xl font-medium tabular-nums text-[var(--text-primary)]">
                  {loading ? "—" : item.value}
                </span>
                <ArrowRight
                  size={14}
                  className="text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent)]"
                />
              </div>
            </NavLink>
          ))}
        </div>
      </section>

      {/* Continue Reading */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
              Continue reading
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              Resume from your last saved page.
            </p>
          </div>
          <NavLink
            to="/recent"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            All history
            <ArrowRight size={13} />
          </NavLink>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-[var(--text-secondary)]">
            <LoaderCircle size={18} className="mr-2 animate-spin" />
            <span className="text-sm">Loading reading history...</span>
          </div>
        ) : recentRead.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {recentRead.map((book) => (
              <NavLink
                key={book.id}
                to={`/reader/${book.id}?page=${book.currentPage}`}
                className="surface-card flex flex-col overflow-hidden transition-colors hover:border-[var(--border-strong)]"
              >
                <BookCoverHeader doc={book} />
                <div className="flex flex-1 flex-col p-4">
                  <span className="text-[11px] font-medium text-[var(--accent)]">
                    {book.category}
                  </span>
                  <h3 className="mt-1 line-clamp-2 font-serif text-lg font-medium leading-snug text-[var(--text-primary)]">
                    {book.title}
                  </h3>

                  <div className="mt-auto pt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs tabular-nums text-[var(--text-secondary)]">
                      <span>
                        Page {book.currentPage} of{" "}
                        {book.totalPages > 0 ? book.totalPages : "—"}
                      </span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {book.progressPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${book.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </NavLink>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="No reading history yet"
            description="Open any PDF from your library to track your reading progress here."
            action={
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="btn-primary"
              >
                <Plus size={15} />
                Add PDF
              </button>
            }
          />
        )}
      </section>

      {/* Recently Added */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
              Recently added
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              Latest uploads stored locally.
            </p>
          </div>
          <NavLink
            to="/recently-added"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            View all
            <ArrowRight size={13} />
          </NavLink>
        </div>

        {recentlyAdded.length > 0 ? (
          <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
            {recentlyAdded.map((doc) => (
              <NavLink
                key={doc.id}
                to={`/reader/${doc.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-[var(--bg-subtle)]/60"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <RecentRowThumb doc={doc} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {doc.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                      {doc.category}
                      {doc.author ? ` • ${doc.author}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4 text-xs tabular-nums text-[var(--text-muted)]">
                  <span className="hidden sm:inline">
                    {formatFileSize(doc.fileSize)}
                  </span>
                  <span>{formatDate(doc.createdAt)}</span>
                  <ArrowRight size={14} className="text-[var(--text-muted)]" />
                </div>
              </NavLink>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            title="Your library is empty"
            description="Upload PDFs from your device to build a private offline reading collection."
            action={
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="btn-secondary"
              >
                <Plus size={15} />
                Upload PDF
              </button>
            }
          />
        )}
      </section>
    </div>
  );
}
