import { NavLink } from "react-router-dom";
import { motion } from "motion/react";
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
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-[#26241f] sm:text-4xl dark:text-[#efeae2]">
          Recently Opened
        </h1>
        <p className="mt-1.5 text-sm text-[#68645c] dark:text-[#b5afa4]">
          Documents ordered by the last time you opened them, with saved page progress.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#68645c]">
          <LoaderCircle size={22} className="mr-3 animate-spin" />
          <span className="text-sm">Loading reading history...</span>
        </div>
      ) : recentDocs.length > 0 ? (
        <div className="space-y-3">
          {recentDocs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#eae6dd] bg-white p-5 transition hover:border-[#d8d1c4] hover:shadow-sm sm:flex-row sm:items-center dark:border-[#312e29] dark:bg-[#201e1b]"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#f3e7dc] px-2.5 py-0.5 text-[11px] font-semibold text-[#8d4d2f] dark:bg-[#2d221b] dark:text-[#d88964]">
                    {doc.category}
                  </span>
                  <span
                    className="flex items-center gap-1 text-xs text-[#938e84]"
                    title={formatDate(doc.lastOpenedAt, {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  >
                    <Clock size={13} />
                    Opened {formatRelativeDate(doc.lastOpenedAt)}
                  </span>
                </div>

                <h2 className="mt-2 truncate font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
                  {doc.title}
                </h2>

                <div className="mt-3 max-w-md">
                  <div className="mb-1 flex justify-between text-xs text-[#68645c] dark:text-[#b5afa4]">
                    <span>
                      Page {doc.currentPage} of{" "}
                      {doc.totalPages > 0 ? doc.totalPages : "—"}
                    </span>
                    <span>{doc.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#eeeae1] dark:bg-[#2f2c27]">
                    <div
                      className="h-full rounded-full bg-[#a65e3b] dark:bg-[#c8764f]"
                      style={{ width: `${doc.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <NavLink
                to={`/reader/${doc.id}?page=${doc.currentPage}`}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
              >
                <BookOpen size={15} />
                Reopen
                <ArrowRight size={15} />
              </NavLink>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Clock}
          title="No recently opened PDFs"
          description="Once you open any document from your library, it will appear here so you can easily resume reading."
          action={
            <NavLink
              to="/documents"
              className="inline-flex items-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f]"
            >
              Browse All Documents
            </NavLink>
          }
        />
      )}
    </motion.div>
  );
}
