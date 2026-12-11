import { useEffect, useState } from "react";
import { NavLink, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import {
  Search,
  FileText,
  NotebookPen,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { searchLibraryDocuments } from "../services/documentService.js";
import { searchNotes } from "../services/noteService.js";
import { formatDate, formatFileSize } from "../utils/formatters.js";
import EmptyState from "../components/common/EmptyState.jsx";

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const trimmed = query.trim();

  const [results, setResults] = useState({
    forQuery: "",
    docs: [],
    notes: [],
  });

  useEffect(() => {
    if (!trimmed) return;

    let active = true;
    Promise.all([searchLibraryDocuments(trimmed), searchNotes(trimmed)]).then(
      ([docs, notes]) => {
        if (active) {
          setResults({ forQuery: trimmed, docs, notes });
        }
      }
    );

    return () => {
      active = false;
    };
  }, [trimmed]);

  function handleQueryChange(val) {
    if (val.trim()) {
      setSearchParams({ q: val }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

  const loading = Boolean(trimmed) && results.forQuery !== trimmed;
  const docResults = trimmed && !loading ? results.docs : [];
  const noteResults = trimmed && !loading ? results.notes : [];
  const totalCount = docResults.length + noteResults.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-[#26241f] sm:text-4xl dark:text-[#efeae2]">
          Search Library
        </h1>
        <p className="mt-1.5 text-sm text-[#68645c] dark:text-[#b5afa4]">
          Search across PDF titles, authors, descriptions, tags, and personal notes.
        </p>
      </div>

      <div className="relative max-w-2xl">
        <Search
          size={18}
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#938e84]"
        />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Type keywords to search documents and notes..."
          className="w-full rounded-2xl border border-[#e3ddd2] bg-white py-3 pr-4 pl-11 text-sm text-[#26241f] placeholder-[#938e84] shadow-xs outline-none transition focus:border-[#a65e3b] dark:border-[#312e29] dark:bg-[#201e1b] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
        />
      </div>

      {!trimmed ? (
        <EmptyState
          icon={Search}
          title="Search your entire archive"
          description="Find PDFs by title, author, description, or tag, as well as study notes and annotations."
        />
      ) : loading ? (
        <div className="flex items-center justify-center py-16 text-[#68645c]">
          <LoaderCircle size={20} className="mr-2.5 animate-spin" />
          <span className="text-sm">Searching local library...</span>
        </div>
      ) : totalCount === 0 ? (
        <EmptyState
          icon={Search}
          title={`No results for "${trimmed}"`}
          description="No PDFs, tags, authors, or notes matched your query. Try fewer or different keywords."
        />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
              Documents ({docResults.length})
            </h2>
            {docResults.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {docResults.map((doc) => (
                  <NavLink
                    key={doc.id}
                    to={`/reader/${doc.id}`}
                    className="group flex items-start justify-between gap-3 rounded-2xl border border-[#eae6dd] bg-white p-4 transition hover:border-[#a65e3b]/50 hover:shadow-xs dark:border-[#312e29] dark:bg-[#201e1b]"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3e7dc] text-[#a65e3b] dark:bg-[#2d221b] dark:text-[#c8764f]">
                        <FileText size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#a65e3b] dark:text-[#c8764f]">
                            {doc.category}
                          </span>
                          {doc.author && (
                            <span className="truncate text-xs text-[#938e84]">
                              • {doc.author}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate font-serif text-lg font-medium text-[#26241f] dark:text-[#efeae2]">
                          {doc.title}
                        </p>
                        {doc.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#68645c] dark:text-[#b5afa4]">
                            {doc.description}
                          </p>
                        )}
                        <p className="mt-2 text-[11px] text-[#938e84]">
                          {formatFileSize(doc.fileSize)} • Added{" "}
                          {formatDate(doc.createdAt)}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      size={16}
                      className="mt-1 shrink-0 text-[#938e84] transition-transform group-hover:translate-x-0.5 group-hover:text-[#a65e3b]"
                    />
                  </NavLink>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#938e84]">No matching documents.</p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
              Notes ({noteResults.length})
            </h2>
            {noteResults.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {noteResults.map((note) => (
                  <NavLink
                    key={note.id}
                    to={`/notes?noteId=${note.id}`}
                    className="group flex items-start justify-between gap-3 rounded-2xl border border-[#eae6dd] bg-white p-4 transition hover:border-[#a65e3b]/50 hover:shadow-xs dark:border-[#312e29] dark:bg-[#201e1b]"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e6ece8] text-[#3e5c4a] dark:bg-[#1e2a23] dark:text-[#86b397]">
                        <NotebookPen size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-semibold uppercase tracking-wide text-[#a65e3b] dark:text-[#c8764f]">
                            {note.category || "Note"}
                          </span>
                          {note.documentTitle && (
                            <span className="truncate text-[#938e84]">
                              • {note.documentTitle}
                              {note.pageNumber ? ` (p. ${note.pageNumber})` : ""}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate font-serif text-lg font-medium text-[#26241f] dark:text-[#efeae2]">
                          {note.title}
                        </p>
                        {note.content && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#68645c] dark:text-[#b5afa4]">
                            {note.content}
                          </p>
                        )}
                      </div>
                    </div>
                    <ArrowRight
                      size={16}
                      className="mt-1 shrink-0 text-[#938e84] transition-transform group-hover:translate-x-0.5 group-hover:text-[#a65e3b]"
                    />
                  </NavLink>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#938e84]">No matching notes.</p>
            )}
          </section>
        </div>
      )}
    </motion.div>
  );
}
