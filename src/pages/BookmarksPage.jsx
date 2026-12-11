import { useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { motion } from "motion/react";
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
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[#26241f] sm:text-4xl dark:text-[#efeae2]">
            Bookmarks
          </h1>
          <p className="mt-1.5 text-sm text-[#68645c] dark:text-[#b5afa4]">
            Saved documents and specific pages you want to revisit quickly.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-xl border border-[#eae6dd] bg-white p-1 dark:border-[#312e29] dark:bg-[#201e1b]">
          {[
            { id: "all", label: "All" },
            { id: "documents", label: "Documents" },
            { id: "pages", label: "Pages" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === tab.id
                  ? "bg-[#a65e3b] text-white dark:bg-[#c8764f]"
                  : "text-[#68645c] hover:text-[#26241f] dark:text-[#b5afa4] dark:hover:text-[#efeae2]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#68645c]">
          <LoaderCircle size={22} className="mr-3 animate-spin" />
          <span className="text-sm">Loading bookmarks...</span>
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((bm) => {
            const isPage = (bm.pageNumber ?? 0) > 0;
            const targetUrl = isPage
              ? `/reader/${bm.pdfId}?page=${bm.pageNumber}`
              : `/reader/${bm.pdfId}`;

            return (
              <div
                key={bm.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#eae6dd] bg-white p-5 transition hover:border-[#d8d1c4] hover:shadow-xs dark:border-[#312e29] dark:bg-[#201e1b]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3e7dc] text-[#a65e3b] dark:bg-[#2d221b] dark:text-[#c8764f]">
                      {isPage ? (
                        <Bookmark size={18} className="fill-current" />
                      ) : (
                        <FileText size={18} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#f5f2eb] px-2.5 py-0.5 text-[11px] font-semibold text-[#68645c] dark:bg-[#292622] dark:text-[#b5afa4]">
                          {bm.document.category}
                        </span>
                        {isPage ? (
                          <span className="rounded-full bg-[#f3e7dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#8d4d2f] dark:bg-[#2d221b] dark:text-[#d88964]">
                            Page {bm.pageNumber}
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-[#938e84]">
                            Document
                          </span>
                        )}
                      </div>

                      <h2 className="mt-1.5 line-clamp-2 font-serif text-lg font-medium text-[#26241f] dark:text-[#efeae2]">
                        {bm.document.title}
                      </h2>
                      <p className="mt-1 text-xs text-[#938e84]">
                        Saved {formatDate(bm.createdAt)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(bm)}
                    className="rounded-lg p-1.5 text-[#938e84] transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    title="Remove bookmark"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <NavLink
                  to={targetUrl}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f5f1ea] px-4 py-2 text-xs font-semibold text-[#26241f] transition hover:bg-[#a65e3b] hover:text-white dark:bg-[#292622] dark:text-[#efeae2] dark:hover:bg-[#c8764f]"
                >
                  {isPage ? `Jump to Page ${bm.pageNumber}` : "Open Document"}
                  <ArrowRight size={14} />
                </NavLink>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks yet"
          description="Bookmark any PDF from the library or bookmark individual pages inside the PDF reader."
          action={
            <NavLink
              to="/documents"
              className="inline-flex items-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f]"
            >
              Browse Documents
            </NavLink>
          }
        />
      )}
    </motion.div>
  );
}
