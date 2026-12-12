import { useEffect, useState } from "react";
import { NavLink, useSearchParams } from "react-router-dom";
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
    <div className="space-y-6">
      <div className="border-b border-[var(--border-default)] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Search
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Find documents by title, author, description, or tag, alongside your notes.
        </p>
      </div>

      <div className="relative max-w-xl">
        <Search
          size={16}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-muted)]"
        />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Search PDFs, authors, tags, and notes..."
          className="input-field pl-10"
        />
      </div>

      {!trimmed ? (
        <EmptyState
          icon={Search}
          title="Enter a search term"
          description="Search matches across all locally stored PDFs and study notes."
        />
      ) : loading ? (
        <div className="flex items-center justify-center py-16 text-[var(--text-secondary)]">
          <LoaderCircle size={18} className="mr-2 animate-spin" />
          <span className="text-sm">Searching library...</span>
        </div>
      ) : totalCount === 0 ? (
        <EmptyState
          icon={Search}
          title={`No matches for "${trimmed}"`}
          description="No documents or notes matched your query. Try different keywords."
        />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-[10px] font-medium tracking-[0.08em] text-[var(--text-muted)] uppercase">
              Documents ({docResults.length})
            </h2>
            {docResults.length > 0 ? (
              <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
                {docResults.map((doc) => (
                  <NavLink
                    key={doc.id}
                    to={`/reader/${doc.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-[var(--bg-subtle)]/50"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                        <FileText size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="font-medium tracking-wide text-[var(--text-muted)] uppercase">
                            {doc.category}
                          </span>
                          {doc.author && (
                            <span className="truncate text-[var(--text-muted)]">
                              · {doc.author}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[13px] font-medium text-[var(--text-primary)]">
                          {doc.title}
                        </p>
                        {doc.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                            {doc.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums text-[var(--text-muted)]">
                      <span className="hidden sm:inline">
                        {formatFileSize(doc.fileSize)} •{" "}
                        {formatDate(doc.createdAt)}
                      </span>
                      <ArrowRight size={14} />
                    </div>
                  </NavLink>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                No matching documents.
              </p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-[10px] font-medium tracking-[0.08em] text-[var(--text-muted)] uppercase">
              Notes ({noteResults.length})
            </h2>
            {noteResults.length > 0 ? (
              <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
                {noteResults.map((note) => (
                  <NavLink
                    key={note.id}
                    to={`/notes?noteId=${note.id}`}
                    className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-[var(--bg-subtle)]/50"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                        <NotebookPen size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-medium tracking-wide text-[var(--text-muted)] uppercase">
                            {note.category || "Note"}
                          </span>
                          {note.documentTitle && (
                            <span className="truncate text-[var(--text-muted)]">
                              · {note.documentTitle}
                              {note.pageNumber ? ` (p. ${note.pageNumber})` : ""}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[13px] font-medium text-[var(--text-primary)]">
                          {note.title}
                        </p>
                        {note.content && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                            {note.content}
                          </p>
                        )}
                      </div>
                    </div>
                    <ArrowRight
                      size={14}
                      className="shrink-0 text-[var(--text-muted)]"
                    />
                  </NavLink>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                No matching notes.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
