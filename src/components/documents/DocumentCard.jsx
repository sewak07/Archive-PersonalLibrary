import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  FileText,
  Bookmark,
  MoreHorizontal,
  Pencil,
  Trash2,
  Download,
  BookOpen,
} from "lucide-react";
import { formatDate, formatFileSize } from "../../utils/formatters.js";
import { useCoverImageUrl } from "../../hooks/useCoverImageUrl.js";

export default function DocumentCard({
  doc,
  viewMode = "grid",
  onToggleBookmark,
  onEdit,
  onDelete,
  onExportPdf,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  const readerHref = `/reader/${doc.id}`;
  const progress = doc.progressPercent || 0;
  const coverUrl = useCoverImageUrl(
    doc.id,
    Boolean(doc.hasCover),
    doc.coverUpdatedAt
  );

  const optionsMenu = menuOpen && (
    <div
      role="menu"
      className="absolute right-0 z-20 mt-1.5 w-44 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-1 shadow-lg"
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMenuOpen(false);
          onEdit?.(doc);
        }}
        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
      >
        <Pencil size={14} className="text-[var(--text-secondary)]" />
        Edit information
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMenuOpen(false);
          onExportPdf?.(doc);
        }}
        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
      >
        <Download size={14} className="text-[var(--text-secondary)]" />
        Export PDF
      </button>
      <div className="my-1 border-t border-[var(--border-default)]" />
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setMenuOpen(false);
          onDelete?.(doc);
        }}
        className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[var(--danger)] transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
      >
        <Trash2 size={14} />
        Delete document
      </button>
    </div>
  );

  if (viewMode === "list") {
    return (
      <article className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--bg-subtle)]/50 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <NavLink
            to={readerHref}
            className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--accent)]"
            aria-label={`Open ${doc.title}`}
          >
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={`${doc.title} cover`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <FileText size={18} strokeWidth={1.6} />
            )}
          </NavLink>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-medium text-[var(--accent)]">
                {doc.category}
              </span>
              {doc.author && (
                <span className="truncate text-[var(--text-secondary)]">
                  • {doc.author}
                </span>
              )}
            </div>

            <NavLink
              to={readerHref}
              className="mt-0.5 block truncate font-serif text-base font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
            >
              {doc.title}
            </NavLink>

            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums text-[var(--text-muted)]">
              <span>{formatFileSize(doc.fileSize)}</span>
              <span>•</span>
              <span>Added {formatDate(doc.createdAt)}</span>
              {progress > 0 && (
                <>
                  <span>•</span>
                  <span className="font-medium text-[var(--accent)]">
                    {progress}% read
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onToggleBookmark?.(doc)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
              doc.isBookmarked
                ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            }`}
            title={doc.isBookmarked ? "Remove bookmark" : "Bookmark document"}
            aria-label={
              doc.isBookmarked ? "Remove bookmark" : "Bookmark document"
            }
          >
            <Bookmark
              size={15}
              className={doc.isBookmarked ? "fill-current" : ""}
            />
          </button>

          <NavLink to={readerHref} className="btn-secondary h-8 px-3 text-xs">
            <BookOpen size={13} />
            Open
          </NavLink>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              aria-label="More options"
              aria-expanded={menuOpen}
            >
              <MoreHorizontal size={15} />
            </button>
            {optionsMenu}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="surface-card flex flex-col overflow-hidden transition-colors hover:border-[var(--border-strong)]">
      {/* Cover Preview */}
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--border-default)] bg-[var(--bg-subtle)]">
        <NavLink
          to={readerHref}
          className="flex h-full w-full items-center justify-center"
          aria-label={`Open ${doc.title}`}
        >
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={`${doc.title} cover`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-16 w-12 flex-col items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)]">
              <FileText
                size={22}
                strokeWidth={1.6}
                className="text-[var(--accent)]"
              />
              <span className="mt-0.5 text-[9px] font-semibold tracking-wider text-[var(--text-muted)]">
                PDF
              </span>
            </div>
          )}
        </NavLink>

        {/* Top-right Actions */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleBookmark?.(doc)}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md border shadow-xs transition-colors ${
              doc.isBookmarked
                ? "border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--accent)]"
                : "border-[var(--border-default)] bg-[var(--bg-surface)]/95 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            title={doc.isBookmarked ? "Remove bookmark" : "Bookmark document"}
            aria-label={
              doc.isBookmarked ? "Remove bookmark" : "Bookmark document"
            }
          >
            <Bookmark
              size={14}
              className={doc.isBookmarked ? "fill-current" : ""}
            />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)]/95 text-[var(--text-secondary)] shadow-xs transition-colors hover:text-[var(--text-primary)]"
              aria-label="More options"
              aria-expanded={menuOpen}
            >
              <MoreHorizontal size={14} />
            </button>
            {optionsMenu}
          </div>
        </div>
      </div>

      {/* Document Info */}
      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-medium text-[var(--accent)]">
          {doc.category}
        </span>

        <NavLink
          to={readerHref}
          className="mt-1 line-clamp-2 font-serif text-[17px] font-medium leading-snug text-[var(--text-primary)] hover:text-[var(--accent)]"
        >
          {doc.title}
        </NavLink>

        {doc.author && (
          <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
            {doc.author}
          </p>
        )}

        {doc.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
            {doc.description}
          </p>
        )}

        {Array.isArray(doc.tags) && doc.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {doc.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
              >
                {tag}
              </span>
            ))}
            {doc.tags.length > 3 && (
              <span className="text-[11px] text-[var(--text-muted)]">
                +{doc.tags.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          {progress > 0 && (
            <div className="mb-3">
              <div className="mb-1 flex justify-between text-[11px] tabular-nums text-[var(--text-secondary)]">
                <span>
                  Page {doc.readingProgress?.currentPage || 1} of{" "}
                  {doc.readingProgress?.totalPages || "—"}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-xs tabular-nums text-[var(--text-muted)]">
            <span>{formatFileSize(doc.fileSize)}</span>
            <span>{formatDate(doc.createdAt)}</span>
          </div>

          <NavLink
            to={readerHref}
            className="btn-secondary mt-3 h-8 w-full text-xs"
          >
            <BookOpen size={13} />
            {progress > 0 ? "Continue reading" : "Open"}
          </NavLink>
        </div>
      </div>
    </article>
  );
}
