import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useSearchParams } from "react-router-dom";
import {
  NotebookPen,
  Plus,
  Search,
  Trash2,
  BookOpen,
  Check,
  LoaderCircle,
} from "lucide-react";
import { PDF_CATEGORIES } from "../services/database.js";
import { getAllDocuments } from "../services/documentService.js";
import {
  createNote,
  deleteNote,
  getAllNotes,
  updateNote,
} from "../services/noteService.js";
import { useLiveQuery } from "../hooks/useLiveQuery.js";
import { formatRelativeDate } from "../utils/formatters.js";
import { useApp } from "../context/appContextValue.js";
import ConfirmDialog from "../components/common/ConfirmDialog.jsx";
import EmptyState from "../components/common/EmptyState.jsx";

function NoteEditor({ note, documents, onRequestDelete }) {
  const [draftTitle, setDraftTitle] = useState(() => note.title || "");
  const [draftCategory, setDraftCategory] = useState(
    () => note.category || "Learning"
  );
  const [draftPdfId, setDraftPdfId] = useState(() =>
    note.pdfId !== null && note.pdfId !== undefined ? String(note.pdfId) : ""
  );
  const [draftPage, setDraftPage] = useState(() =>
    note.pageNumber !== null && note.pageNumber !== undefined
      ? String(note.pageNumber)
      : ""
  );
  const [draftContent, setDraftContent] = useState(() => note.content || "");
  const [saveState, setSaveState] = useState("idle");
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!dirtyRef.current) return;

    const timer = setTimeout(async () => {
      setSaveState("saving");
      try {
        await updateNote(note.id, {
          title: draftTitle,
          category: draftCategory,
          pdfId: draftPdfId || null,
          pageNumber: draftPdfId && draftPage ? Number(draftPage) : null,
          content: draftContent,
        });
        dirtyRef.current = false;
        setSaveState("saved");
      } catch {
        setSaveState("idle");
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [note.id, draftTitle, draftCategory, draftPdfId, draftPage, draftContent]);

  function updateField(setter) {
    return (value) => {
      dirtyRef.current = true;
      setSaveState("saving");
      setter(value);
    };
  }

  return (
    <div className="flex h-full flex-col p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3.5">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          {saveState === "saving" ? (
            <>
              <LoaderCircle size={13} className="animate-spin" />
              <span>Saving...</span>
            </>
          ) : saveState === "saved" ? (
            <>
              <Check size={13} className="text-[var(--success)]" />
              <span className="text-[var(--success)]">Saved locally</span>
            </>
          ) : (
            <span>Updated {formatRelativeDate(note.updatedAt)}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {draftPdfId && (
            <NavLink
              to={
                draftPage
                  ? `/reader/${draftPdfId}?page=${draftPage}`
                  : `/reader/${draftPdfId}`
              }
              className="btn-secondary h-8 px-3 text-xs"
            >
              <BookOpen size={13} />
              Open PDF
            </NavLink>
          )}

          <button
            type="button"
            onClick={() => onRequestDelete(note)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--danger)] transition-colors hover:border-red-200 hover:bg-red-50 dark:hover:border-red-900/50 dark:hover:bg-red-950/30"
          >
            <Trash2 size={13} />
            Delete
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col space-y-4">
        <input
          type="text"
          value={draftTitle}
          onChange={(e) => updateField(setDraftTitle)(e.target.value)}
          placeholder="Note title"
          aria-label="Note title"
          className="w-full border-none bg-transparent font-serif text-2xl font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Category
            </label>
            <select
              value={draftCategory}
              onChange={(e) => updateField(setDraftCategory)(e.target.value)}
              className="input-field h-9 text-xs"
            >
              {PDF_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Linked PDF
            </label>
            <select
              value={draftPdfId}
              onChange={(e) => {
                const nextPdfId = e.target.value;
                dirtyRef.current = true;
                setSaveState("saving");
                setDraftPdfId(nextPdfId);
                if (!nextPdfId) setDraftPage("");
              }}
              className="input-field h-9 text-xs"
            >
              <option value="">None (general note)</option>
              {documents.map((doc) => (
                <option key={doc.id} value={String(doc.id)}>
                  {doc.title || doc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Page Number
            </label>
            <input
              type="number"
              min={1}
              disabled={!draftPdfId}
              value={draftPage}
              onChange={(e) => updateField(setDraftPage)(e.target.value)}
              placeholder={draftPdfId ? "Optional" : "Select PDF"}
              className="input-field h-9 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-1 flex-col">
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Content
          </label>
          <textarea
            rows={12}
            value={draftContent}
            onChange={(e) => updateField(setDraftContent)(e.target.value)}
            placeholder="Write study notes, key takeaways, or quotes..."
            className="textarea-field flex-1"
          />
        </div>
      </div>
    </div>
  );
}

export default function NotesPage() {
  const { showToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [noteToDelete, setNoteToDelete] = useState(null);

  const { data: notes, loading } = useLiveQuery(() => getAllNotes(), [], []);
  const { data: documents } = useLiveQuery(() => getAllDocuments(), [], []);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      if (categoryFilter !== "All" && note.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        note.title,
        note.content,
        note.category,
        note.documentTitle,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [notes, categoryFilter, searchQuery]);

  const paramNoteId = Number(searchParams.get("noteId"));
  const effectiveSelectedId =
    paramNoteId && notes.some((n) => n.id === paramNoteId)
      ? paramNoteId
      : selectedNoteId && notes.some((n) => n.id === selectedNoteId)
      ? selectedNoteId
      : filteredNotes[0]?.id ?? null;

  const activeNote = useMemo(
    () => notes.find((n) => n.id === effectiveSelectedId) || null,
    [notes, effectiveSelectedId]
  );

  async function handleCreateNote() {
    try {
      const created = await createNote({
        title: "Untitled Note",
        content: "",
        category: categoryFilter !== "All" ? categoryFilter : "Learning",
      });
      setSelectedNoteId(created.id);
      setSearchParams({ noteId: String(created.id) }, { replace: true });
      showToast({ type: "success", title: "Created new note" });
    } catch (err) {
      showToast({
        type: "error",
        title: "Could not create note",
        description: err?.message || "",
      });
    }
  }

  async function handleDeleteConfirmed() {
    if (!noteToDelete) return;
    try {
      await deleteNote(noteToDelete.id);
      if (effectiveSelectedId === noteToDelete.id) {
        setSelectedNoteId(null);
        setSearchParams({}, { replace: true });
      }
      setNoteToDelete(null);
      showToast({ type: "success", title: "Note deleted" });
    } catch (err) {
      showToast({
        type: "error",
        title: "Delete failed",
        description: err?.message || "",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-default)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)]">
            Notes
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Write and organize study notes linked to your PDFs. Changes save automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNote}
          className="btn-primary shrink-0"
        >
          <Plus size={16} />
          New Note
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-64">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="input-field h-9 pl-9 text-xs sm:text-sm"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter notes by category"
          className="inline-flex w-fit rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5"
        >
          {["All", ...PDF_CATEGORIES].map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-secondary)]">
          <LoaderCircle size={20} className="mr-2.5 animate-spin" />
          <span className="text-sm">Loading notes...</span>
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="No notes yet"
          description="Create standalone study notes or link notes to a specific PDF and page."
          action={
            <button
              type="button"
              onClick={handleCreateNote}
              className="btn-primary"
            >
              <Plus size={15} />
              New Note
            </button>
          }
        />
      ) : (
        <div className="surface-card grid grid-cols-1 divide-y divide-[var(--border-default)] overflow-hidden lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Note List */}
          <div className="max-h-[420px] divide-y divide-[var(--border-default)] overflow-y-auto lg:col-span-4 lg:max-h-[640px]">
            {filteredNotes.length > 0 ? (
              filteredNotes.map((note) => {
                const isSelected = note.id === effectiveSelectedId;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setSelectedNoteId(note.id);
                      setSearchParams(
                        { noteId: String(note.id) },
                        { replace: true }
                      );
                    }}
                    className={`w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? "bg-[var(--bg-subtle)]"
                        : "hover:bg-[var(--bg-subtle)]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-[var(--accent)]">
                        {note.category || "Learning"}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {formatRelativeDate(note.updatedAt)}
                      </span>
                    </div>
                    <h2 className="mt-1 truncate font-serif text-base font-medium text-[var(--text-primary)]">
                      {note.title || "Untitled Note"}
                    </h2>
                    {note.documentTitle && (
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                        {note.documentTitle}
                        {note.pageNumber ? ` • p. ${note.pageNumber}` : ""}
                      </p>
                    )}
                    {note.content && (
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                        {note.content}
                      </p>
                    )}
                  </button>
                );
              })
            ) : (
              <p className="p-6 text-center text-sm text-[var(--text-muted)]">
                No notes match your search.
              </p>
            )}
          </div>

          {/* Note Editor */}
          <div className="lg:col-span-8">
            {activeNote ? (
              <NoteEditor
                key={activeNote.id}
                note={activeNote}
                documents={documents}
                onRequestDelete={setNoteToDelete}
              />
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-[var(--text-muted)]">
                Select a note or create a new one.
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(noteToDelete)}
        destructive
        title="Delete note?"
        description={`Are you sure you want to delete "${noteToDelete?.title || "this note"}"? This action cannot be undone.`}
        confirmLabel="Delete Note"
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setNoteToDelete(null)}
      />
    </div>
  );
}
