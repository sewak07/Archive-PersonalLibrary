import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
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
  const [saveState, setSaveState] = useState("idle"); // "idle" | "saving" | "saved"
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
    <div className="rounded-2xl border border-[#eae6dd] bg-white p-5 sm:p-6 dark:border-[#312e29] dark:bg-[#201e1b]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#f0ece3] pb-4 dark:border-[#2c2924]">
        <div className="flex items-center gap-2 text-xs text-[#938e84]">
          {saveState === "saving" ? (
            <>
              <LoaderCircle size={13} className="animate-spin" />
              <span>Saving...</span>
            </>
          ) : saveState === "saved" ? (
            <>
              <Check size={13} className="text-emerald-600" />
              <span className="text-emerald-700 dark:text-emerald-400">
                Saved locally
              </span>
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#eae6dd] bg-[#faf8f4] px-3 py-1.5 text-xs font-medium text-[#26241f] transition hover:border-[#a65e3b] hover:text-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            >
              <BookOpen size={14} />
              Open PDF
            </NavLink>
          )}

          <button
            type="button"
            onClick={() => onRequestDelete(note)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <input
          type="text"
          value={draftTitle}
          onChange={(e) => updateField(setDraftTitle)(e.target.value)}
          placeholder="Note title..."
          aria-label="Note title"
          className="w-full border-none bg-transparent font-serif text-2xl font-medium text-[#26241f] outline-none placeholder:text-[#938e84] dark:text-[#efeae2]"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
              Category
            </label>
            <select
              value={draftCategory}
              onChange={(e) => updateField(setDraftCategory)(e.target.value)}
              className="w-full rounded-xl border border-[#e3ddd2] bg-[#faf8f4] px-3 py-2 text-xs font-medium text-[#26241f] outline-none focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            >
              {PDF_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
              Linked PDF (optional)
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
              className="w-full rounded-xl border border-[#e3ddd2] bg-[#faf8f4] px-3 py-2 text-xs font-medium text-[#26241f] outline-none focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            >
              <option value="">General note (no PDF)</option>
              {documents.map((doc) => (
                <option key={doc.id} value={String(doc.id)}>
                  {doc.title || doc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
              Page Number (optional)
            </label>
            <input
              type="number"
              min={1}
              disabled={!draftPdfId}
              value={draftPage}
              onChange={(e) => updateField(setDraftPage)(e.target.value)}
              placeholder={draftPdfId ? "e.g. 14" : "Select PDF first"}
              className="w-full rounded-xl border border-[#e3ddd2] bg-[#faf8f4] px-3 py-2 text-xs text-[#26241f] outline-none focus:border-[#a65e3b] disabled:opacity-50 dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
            Notes
          </label>
          <textarea
            rows={13}
            value={draftContent}
            onChange={(e) => updateField(setDraftContent)(e.target.value)}
            placeholder="Write thoughts, excerpts, or study notes..."
            className="w-full rounded-xl border border-[#e3ddd2] bg-[#faf8f4] p-4 text-sm leading-relaxed text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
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
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[#26241f] sm:text-4xl dark:text-[#efeae2]">
            Notes
          </h1>
          <p className="mt-1.5 text-sm text-[#68645c] dark:text-[#b5afa4]">
            Capture reading insights, summaries, and page-specific study notes. Changes auto-save locally.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNote}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#8d4d2f] dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
        >
          <Plus size={16} />
          New Note
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#eae6dd] bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#312e29] dark:bg-[#201e1b]">
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#938e84]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes or linked PDFs..."
            className="w-full rounded-xl border border-[#e3ddd2] bg-[#faf8f4] py-2 pr-3 pl-9 text-sm text-[#26241f] placeholder-[#938e84] outline-none focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", ...PDF_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                categoryFilter === cat
                  ? "bg-[#a65e3b] text-white dark:bg-[#c8764f]"
                  : "bg-[#f5f2eb] text-[#68645c] hover:bg-[#ebe5da] dark:bg-[#292622] dark:text-[#b5afa4]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#68645c]">
          <LoaderCircle size={22} className="mr-3 animate-spin" />
          <span className="text-sm">Loading notes...</span>
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="No notes yet"
          description="Create standalone study notes or link notes directly to a PDF and page number."
          action={
            <button
              type="button"
              onClick={handleCreateNote}
              className="inline-flex items-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f]"
            >
              <Plus size={16} />
              Write Your First Note
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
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
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-[#a65e3b] bg-white shadow-xs dark:border-[#c8764f] dark:bg-[#24211d]"
                        : "border-[#eae6dd] bg-white/75 hover:border-[#d5cebf] hover:bg-white dark:border-[#312e29] dark:bg-[#201e1b] dark:hover:bg-[#24211d]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#f3e7dc] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#8d4d2f] dark:bg-[#2d221b] dark:text-[#d88964]">
                        {note.category || "Learning"}
                      </span>
                      <span className="text-[11px] text-[#938e84]">
                        {formatRelativeDate(note.updatedAt)}
                      </span>
                    </div>
                    <h2 className="mt-2 truncate font-serif text-base font-medium text-[#26241f] dark:text-[#efeae2]">
                      {note.title || "Untitled Note"}
                    </h2>
                    {note.documentTitle && (
                      <p className="mt-1 truncate text-[11px] font-medium text-[#a65e3b] dark:text-[#c8764f]">
                        {note.documentTitle}
                        {note.pageNumber ? ` • p. ${note.pageNumber}` : ""}
                      </p>
                    )}
                    {note.content && (
                      <p className="mt-1.5 line-clamp-2 text-xs text-[#68645c] dark:text-[#b5afa4]">
                        {note.content}
                      </p>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-[#dfd9ce] p-6 text-center text-sm text-[#938e84] dark:border-[#312e29]">
                No notes match your search.
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            {activeNote ? (
              <NoteEditor
                key={activeNote.id}
                note={activeNote}
                documents={documents}
                onRequestDelete={setNoteToDelete}
              />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-[#e2ddd2] text-sm text-[#938e84] dark:border-[#312e29]">
                Select a note from the list or create a new one.
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(noteToDelete)}
        destructive
        title="Delete note?"
        description={`Are you sure you want to delete "${noteToDelete?.title || "this note"}"? This cannot be undone.`}
        confirmLabel="Delete Note"
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setNoteToDelete(null)}
      />
    </motion.div>
  );
}
