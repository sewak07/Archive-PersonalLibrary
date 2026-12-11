import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  FileText,
  Bookmark,
  MoreVertical,
  Pencil,
  Trash2,
  Download,
  BookOpen,
} from "lucide-react";
import { formatDate, formatFileSize } from "../../utils/formatters.js";
import { useCoverImageUrl } from "../../hooks/useCoverImageUrl.js";

const CATEGORY_STYLES = {
  Learning:
    "bg-[#f3e7dc] text-[#8d4d2f] dark:bg-[#2d221b] dark:text-[#d88964]",
  Academic:
    "bg-[#e6ece8] text-[#3e5c4a] dark:bg-[#1e2a23] dark:text-[#86b397]",
  Casual:
    "bg-[#ece9f2] text-[#584b70] dark:bg-[#26222f] dark:text-[#b7a8d6]",
};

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
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const categoryClass =
    CATEGORY_STYLES[doc.category] || CATEGORY_STYLES.Learning;
  const readerHref = `/reader/${doc.id}`;
  const progress = doc.progressPercent || 0;
  const coverUrl = useCoverImageUrl(
    doc.id,
    Boolean(doc.hasCover),
    doc.coverUpdatedAt
  );

  if (viewMode === "list") {
    return (
      <article className="group flex flex-col justify-between gap-4 rounded-2xl border border-[#eae6dd] bg-white p-4 transition hover:border-[#d8d1c4] hover:shadow-sm sm:flex-row sm:items-center dark:border-[#312e29] dark:bg-[#201e1b] dark:hover:border-[#423d36]">
        <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
          <NavLink
            to={readerHref}
            className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#eae6dd] bg-[#f5eee6] text-[#a65e3b] dark:border-[#312e29] dark:bg-[#2d221b] dark:text-[#c8764f]"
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
              <FileText size={21} strokeWidth={1.6} />
            )}
          </NavLink>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${categoryClass}`}
              >
                {doc.category}
              </span>
              {doc.author && (
                <span className="truncate text-xs text-[#68645c] dark:text-[#b5afa4]">
                  by {doc.author}
                </span>
              )}
            </div>

            <NavLink
              to={readerHref}
              className="mt-1 block truncate font-serif text-lg font-medium text-[#26241f] transition hover:text-[#a65e3b] dark:text-[#efeae2] dark:hover:text-[#c8764f]"
            >
              {doc.title}
            </NavLink>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#938e84]">
              <span>{formatFileSize(doc.fileSize)}</span>
              <span>•</span>
              <span>Added {formatDate(doc.createdAt)}</span>
              {progress > 0 && (
                <>
                  <span>•</span>
                  <span className="text-[#a65e3b] dark:text-[#c8764f]">
                    {progress}% read
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onToggleBookmark?.(doc)}
            className={`rounded-xl border p-2 transition ${
              doc.isBookmarked
                ? "border-[#a65e3b]/30 bg-[#f6ebe3] text-[#a65e3b] dark:border-[#c8764f]/30 dark:bg-[#2d221b] dark:text-[#c8764f]"
                : "border-[#eae6dd] text-[#938e84] hover:bg-[#f3efe7] hover:text-[#26241f] dark:border-[#312e29] dark:hover:bg-[#292622] dark:hover:text-[#efeae2]"
            }`}
            title={doc.isBookmarked ? "Remove bookmark" : "Bookmark document"}
            aria-label={
              doc.isBookmarked ? "Remove bookmark" : "Bookmark document"
            }
          >
            <Bookmark
              size={16}
              className={doc.isBookmarked ? "fill-current" : ""}
            />
          </button>

          <NavLink
            to={readerHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#a65e3b] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
          >
            <BookOpen size={14} />
            Open
          </NavLink>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="rounded-xl border border-[#eae6dd] p-2 text-[#68645c] transition hover:bg-[#f3efe7] dark:border-[#312e29] dark:text-[#b5afa4] dark:hover:bg-[#292622]"
              aria-label="More options"
            >
              <MoreVertical size={16} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-20 mt-1.5 w-44 rounded-xl border border-[#eae6dd] bg-white p-1.5 shadow-lg dark:border-[#312e29] dark:bg-[#24211d]">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit?.(doc);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#26241f] transition hover:bg-[#f3efe7] dark:text-[#efeae2] dark:hover:bg-[#2f2b26]"
                >
                  <Pencil size={14} />
                  Edit information
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportPdf?.(doc);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#26241f] transition hover:bg-[#f3efe7] dark:text-[#efeae2] dark:hover:bg-[#2f2b26]"
                >
                  <Download size={14} />
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete?.(doc);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 size={14} />
                  Delete document
                </button>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#eae6dd] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#d8d1c4] hover:shadow-md dark:border-[#312e29] dark:bg-[#201e1b] dark:hover:border-[#423d36]">
      {/* Cover Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#f0ece3] bg-[#f6f1e9] dark:border-[#2c2924] dark:bg-[#1a1815]">
        <NavLink
          to={readerHref}
          className="flex h-full w-full items-center justify-center"
          aria-label={`Open ${doc.title}`}
        >
          {coverUrl ? (
            <>
              <img
                src={coverUrl}
                alt={`${doc.title} cover`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/35 to-transparent" />
            </>
          ) : (
            <div className="flex h-16 w-14 flex-col items-center justify-center rounded-lg border border-[#e3dbd0] bg-white shadow-sm transition-transform duration-200 group-hover:scale-105 dark:border-[#38342e] dark:bg-[#24211d]">
              <FileText
                size={26}
                strokeWidth={1.5}
                className="text-[#a65e3b] dark:text-[#c8764f]"
              />
              <span className="mt-0.5 text-[9px] font-bold tracking-wider text-[#938e84]">
                PDF
              </span>
            </div>
          )}
        </NavLink>

        {/* Category pill */}
        <span
          className={`absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${categoryClass}`}
        >
          {doc.category}
        </span>

        {/* Top-right Bookmark & More menu */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleBookmark?.(doc)}
            className={`rounded-lg p-1.5 backdrop-blur-xs transition ${
              doc.isBookmarked
                ? "bg-white/90 text-[#a65e3b] shadow-xs dark:bg-[#2a2621]/90 dark:text-[#c8764f]"
                : coverUrl
                ? "bg-white/80 text-[#48443d] hover:bg-white dark:bg-[#201e1b]/80 dark:text-[#efeae2]"
                : "text-[#8a857b] hover:bg-white/80 hover:text-[#26241f] dark:hover:bg-[#2a2621] dark:hover:text-[#efeae2]"
            }`}
            title={doc.isBookmarked ? "Remove bookmark" : "Bookmark document"}
            aria-label={
              doc.isBookmarked ? "Remove bookmark" : "Bookmark document"
            }
          >
            <Bookmark
              size={16}
              className={doc.isBookmarked ? "fill-current" : ""}
            />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className={`rounded-lg p-1.5 backdrop-blur-xs transition ${
                coverUrl
                  ? "bg-white/80 text-[#48443d] hover:bg-white dark:bg-[#201e1b]/80 dark:text-[#efeae2]"
                  : "text-[#8a857b] hover:bg-white/80 hover:text-[#26241f] dark:hover:bg-[#2a2621] dark:hover:text-[#efeae2]"
              }`}
              aria-label="More options"
            >
              <MoreVertical size={16} />
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-[#eae6dd] bg-white p-1.5 shadow-lg dark:border-[#312e29] dark:bg-[#24211d]">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit?.(doc);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#26241f] transition hover:bg-[#f3efe7] dark:text-[#efeae2] dark:hover:bg-[#2f2b26]"
                >
                  <Pencil size={14} />
                  Edit information
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onExportPdf?.(doc);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#26241f] transition hover:bg-[#f3efe7] dark:text-[#efeae2] dark:hover:bg-[#2f2b26]"
                >
                  <Download size={14} />
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete?.(doc);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 size={14} />
                  Delete document
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <NavLink
          to={readerHref}
          className="line-clamp-2 font-serif text-lg font-medium leading-snug text-[#26241f] transition hover:text-[#a65e3b] dark:text-[#efeae2] dark:hover:text-[#c8764f]"
        >
          {doc.title}
        </NavLink>

        {doc.author && (
          <p className="mt-1 truncate text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
            {doc.author}
          </p>
        )}

        {doc.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#8a857b] dark:text-[#9c968b]">
            {doc.description}
          </p>
        )}

        {Array.isArray(doc.tags) && doc.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {doc.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[#f5f2eb] px-2 py-0.5 text-[11px] text-[#68645c] dark:bg-[#292622] dark:text-[#b5afa4]"
              >
                #{tag}
              </span>
            ))}
            {doc.tags.length > 3 && (
              <span className="text-[11px] text-[#938e84]">
                +{doc.tags.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          {progress > 0 && (
            <div className="mb-3">
              <div className="mb-1 flex justify-between text-[11px] text-[#8a857b]">
                <span>
                  Page {doc.readingProgress?.currentPage || 1} of{" "}
                  {doc.readingProgress?.totalPages || "?"}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#eeeae1] dark:bg-[#2f2c27]">
                <div
                  className="h-full rounded-full bg-[#a65e3b] dark:bg-[#c8764f]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#f0ece3] pt-3 text-xs text-[#938e84] dark:border-[#2c2924]">
            <span>{formatFileSize(doc.fileSize)}</span>
            <span>{formatDate(doc.createdAt)}</span>
          </div>

          <NavLink
            to={readerHref}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f5f1ea] px-3 py-2 text-xs font-semibold text-[#26241f] transition hover:bg-[#a65e3b] hover:text-white dark:bg-[#292622] dark:text-[#efeae2] dark:hover:bg-[#c8764f]"
          >
            <BookOpen size={14} />
            {progress > 0 ? "Continue Reading" : "Open Document"}
          </NavLink>
        </div>
      </div>
    </article>
  );
}
