import { NavLink } from "react-router-dom";
import { motion } from "motion/react";
import {
  BookOpen,
  ArrowRight,
  Clock,
  Sparkles,
  LoaderCircle,
  Library,
  Bookmark,
  Plus,
  GraduationCap,
  Coffee,
  FileText,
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

function BookCoverBanner({ doc, tall = false }) {
  const coverUrl = useCoverImageUrl(
    doc.id,
    Boolean(doc.hasCover),
    doc.coverUpdatedAt
  );

  return (
    <div
      className={`flex items-center justify-center overflow-hidden border-b border-[#eae6dd] bg-[#f4ebe3] dark:border-[#2e2b26] dark:bg-[#251f1a] ${
        tall ? "aspect-[16/10] w-full" : "h-28 w-full"
      }`}
    >
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={`${doc.title} cover`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <BookOpen
          size={38}
          strokeWidth={1.3}
          className="text-[#a65e3b] transition-transform duration-300 group-hover:scale-105 dark:text-[#c8764f]"
        />
      )}
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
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
        recentlyAdded: allDocs.slice(0, 4),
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
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const { stats, recentRead, recentlyAdded } = overviewData;

  const statCards = [
    {
      label: "Total Documents",
      value: stats.total,
      to: "/documents",
      icon: Library,
      accent: "text-[#a65e3b] bg-[#f4ebe3] dark:bg-[#2d221b] dark:text-[#c8764f]",
    },
    {
      label: "Learning",
      value: stats.Learning,
      to: "/learning",
      icon: BookOpen,
      accent: "text-[#8d4d2f] bg-[#f3e7dc] dark:bg-[#2d221b] dark:text-[#d88964]",
    },
    {
      label: "Academic",
      value: stats.Academic,
      to: "/academic",
      icon: GraduationCap,
      accent: "text-[#3e5c4a] bg-[#e6ece8] dark:bg-[#1e2a23] dark:text-[#86b397]",
    },
    {
      label: "Casual",
      value: stats.Casual,
      to: "/casual",
      icon: Coffee,
      accent: "text-[#584b70] bg-[#ece9f2] dark:bg-[#26222f] dark:text-[#b7a8d6]",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      {/* Welcome Section */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#a65e3b] dark:text-[#c8764f]">
            Personal Digital Reading Room
          </p>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[#26241f] sm:text-4xl dark:text-[#efeae2]">
            {getGreeting()}.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#68645c] sm:text-base dark:text-[#b5afa4]">
            Your private offline collection of PDFs, annotations, and study notes — stored locally on this device.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-[#68645c] sm:text-sm dark:text-[#b5afa4]">
          <Clock size={15} className="text-[#a65e3b] dark:text-[#c8764f]" />
          <span>{today}</span>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => openUploadModal()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#8d4d2f] dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
        >
          <Plus size={16} />
          Add PDF
        </button>

        <NavLink
          to="/documents"
          className="inline-flex items-center gap-2 rounded-xl border border-[#eae6dd] bg-white px-4 py-2.5 text-sm font-medium text-[#26241f] transition hover:border-[#d5cebf] hover:bg-[#f6f2ea] dark:border-[#312e29] dark:bg-[#201e1b] dark:text-[#efeae2] dark:hover:bg-[#292622]"
        >
          <Library size={16} className="text-[#a65e3b] dark:text-[#c8764f]" />
          Browse Library
        </NavLink>

        <NavLink
          to="/bookmarks"
          className="inline-flex items-center gap-2 rounded-xl border border-[#eae6dd] bg-white px-4 py-2.5 text-sm font-medium text-[#26241f] transition hover:border-[#d5cebf] hover:bg-[#f6f2ea] dark:border-[#312e29] dark:bg-[#201e1b] dark:text-[#efeae2] dark:hover:bg-[#292622]"
        >
          <Bookmark size={16} className="text-[#a65e3b] dark:text-[#c8764f]" />
          View Bookmarks
        </NavLink>
      </section>

      {/* Statistics */}
      <section
        aria-label="Library statistics"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <NavLink
              key={card.label}
              to={card.to}
              className="group rounded-2xl border border-[#eae6dd] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#d8d1c4] hover:shadow-sm dark:border-[#312e29] dark:bg-[#201e1b] dark:hover:border-[#423d36]"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.accent}`}
                >
                  <Icon size={19} />
                </span>
                <ArrowRight
                  size={15}
                  className="text-[#938e84] opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                />
              </div>
              <p className="mt-4 font-serif text-3xl font-medium text-[#26241f] dark:text-[#efeae2]">
                {loading ? "—" : card.value}
              </p>
              <p className="mt-1 text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
                {card.label}
              </p>
            </NavLink>
          );
        })}
      </section>

      {/* Continue Reading */}
      <section className="rounded-2xl border border-[#eae6dd] bg-white p-5 sm:p-7 dark:border-[#312e29] dark:bg-[#201e1b]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles
                size={17}
                className="text-[#a65e3b] dark:text-[#c8764f]"
              />
              <h2 className="font-serif text-2xl font-medium text-[#26241f] dark:text-[#efeae2]">
                Continue Reading
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#68645c] dark:text-[#b5afa4]">
              Pick up right where you left off.
            </p>
          </div>

          <NavLink
            to="/recent"
            className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#a65e3b] transition hover:text-[#8d4d2f] dark:text-[#c8764f]"
          >
            Recently opened
            <ArrowRight
              size={15}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </NavLink>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-[#68645c]">
            <LoaderCircle size={20} className="mr-2.5 animate-spin" />
            <span className="text-sm">Loading reading history...</span>
          </div>
        ) : recentRead.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {recentRead.map((book) => (
              <div
                key={book.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#eae6dd] bg-[#faf8f4]/60 transition hover:-translate-y-0.5 hover:shadow-md dark:border-[#312e29] dark:bg-[#191715]"
              >
                <BookCoverBanner doc={book} />

                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#a65e3b] dark:text-[#c8764f]">
                    {book.category}
                  </span>
                  <h3 className="mt-1.5 line-clamp-2 font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
                    {book.title}
                  </h3>

                  <p className="mt-2 text-xs text-[#68645c] dark:text-[#b5afa4]">
                    Page {book.currentPage} of{" "}
                    {book.totalPages > 0 ? book.totalPages : "—"}
                  </p>

                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-xs text-[#68645c] dark:text-[#b5afa4]">
                      <span>Progress</span>
                      <span>{book.progressPercent}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#e8e3d9] dark:bg-[#2f2c27]">
                      <div
                        className="h-full rounded-full bg-[#a65e3b] transition-all dark:bg-[#c8764f]"
                        style={{ width: `${book.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <NavLink
                    to={`/reader/${book.id}?page=${book.currentPage}`}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
                  >
                    Continue Reading
                    <ArrowRight size={15} />
                  </NavLink>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="Your reading journey starts here"
            description="Upload a PDF to your library and open it in the reader. Your recently read documents and page progress will appear here."
            action={
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f]"
              >
                <Plus size={16} />
                Add Your First PDF
              </button>
            }
          />
        )}
      </section>

      {/* Recently Added */}
      <section className="rounded-2xl border border-[#eae6dd] bg-white p-5 sm:p-7 dark:border-[#312e29] dark:bg-[#201e1b]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#26241f] dark:text-[#efeae2]">
              Recently Added
            </h2>
            <p className="mt-1 text-sm text-[#68645c] dark:text-[#b5afa4]">
              Latest PDFs stored in your local library.
            </p>
          </div>

          <NavLink
            to="/recently-added"
            className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#a65e3b] transition hover:text-[#8d4d2f] dark:text-[#c8764f]"
          >
            View all
            <ArrowRight
              size={15}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </NavLink>
        </div>

        {recentlyAdded.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyAdded.map((doc) => (
              <NavLink
                key={doc.id}
                to={`/reader/${doc.id}`}
                className="group flex flex-col justify-between rounded-xl border border-[#eae6dd] bg-[#faf8f4]/70 p-4 transition hover:border-[#a65e3b]/50 hover:bg-white dark:border-[#312e29] dark:bg-[#191715] dark:hover:border-[#c8764f]/50 dark:hover:bg-[#221f1b]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#f2e8df] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8d4d2f] dark:bg-[#2d221b] dark:text-[#d88964]">
                      {doc.category}
                    </span>
                    <FileText
                      size={16}
                      className="text-[#938e84] group-hover:text-[#a65e3b] dark:group-hover:text-[#c8764f]"
                    />
                  </div>
                  <h3 className="mt-3 line-clamp-2 font-serif text-base font-medium text-[#26241f] dark:text-[#efeae2]">
                    {doc.title}
                  </h3>
                  {doc.author && (
                    <p className="mt-1 truncate text-xs text-[#68645c] dark:text-[#b5afa4]">
                      {doc.author}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#eae6dd] pt-2.5 text-[11px] text-[#938e84] dark:border-[#2c2924]">
                  <span>{formatFileSize(doc.fileSize)}</span>
                  <span>{formatDate(doc.createdAt)}</span>
                </div>
              </NavLink>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            title="No documents uploaded yet"
            description="Drag and drop any PDF into your library to build an offline personal archive."
            action={
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#dfd9ce] bg-white px-4 py-2 text-sm font-medium text-[#26241f] transition hover:border-[#a65e3b] hover:text-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2]"
              >
                <Plus size={15} />
                Upload PDF
              </button>
            }
          />
        )}
      </section>
    </motion.div>
  );
}
