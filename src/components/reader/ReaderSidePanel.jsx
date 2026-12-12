import { useState } from "react";
import {
  Bookmark,
  NotebookPen,
  Plus,
  Trash2,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useLiveQuery } from "../../hooks/useLiveQuery.js";
import {
  getBookmarksForDocument,
  removeBookmark,
  togglePageBookmark,
} from "../../services/bookmarkService.js";
import {
  createNote,
  deleteNote,
  getNotesForDocument,
  updateNote,
} from "../../services/noteService.js";
import { formatRelativeDate } from "../../utils/formatters.js";
import { useApp } from "../../context/appContextValue.js";

export default function ReaderSidePanel({
  pdfId,
  category,
  currentPage,
  onJumpToPage,
  onClose,
}) {
  const { showToast } = useApp();
  const [activeTab, setActiveTab] = useState("notes");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [linkToCurrentPage, setLinkToCurrentPage] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const { data: bookmarks } = useLiveQuery(
    () => getBookmarksForDocument(pdfId),
    [pdfId],
    []
  );

  const { data: notes } = useLiveQuery(
    () => getNotesForDocument(pdfId),
    [pdfId],
    []
  );

  const pageBookmarks = bookmarks.filter((b) => (b.pageNumber ?? 0) > 0);

  async function handleCreateNote(e) {
    e.preventDefault();
    if (!newTitle.trim() && !newContent.trim()) return;
    setSaving(true);
    try {
      await createNote({
        title: newTitle.trim() || `Page ${currentPage} Note`,
        content: newContent,
        category: category || "Learning",
        pdfId,
        pageNumber: linkToCurrentPage ? currentPage : null,
      });
      setNewTitle("");
      setNewContent("");
      showToast({ type: "success", title: "Note saved" });
    } catch (err) {
      showToast({
        type: "error",
        title: "Could not save note",
        description: err?.message || "",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit(noteId) {
    try {
      await updateNote(noteId, {
        title: editTitle,
        content: editContent,
      });
      setEditingId(null);
      showToast({ type: "success", title: "Note updated" });
    } catch (err) {
      showToast({
        type: "error",
        title: "Update failed",
        description: err?.message || "",
      });
    }
  }

  return (
    <aside className="flex h-full w-full flex-col border-l border-[var(--border-default)] bg-[var(--bg-surface)] sm:w-84">
      <div className="flex items-center justify-between border-b border-[var(--border-default)] px-3.5 py-2.5">
        <div className="inline-flex rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
              activeTab === "notes"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <NotebookPen size={13} />
            Notes ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("bookmarks")}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium ${
              activeTab === "bookmarks"
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Bookmark size={13} />
            Pages ({pageBookmarks.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          aria-label="Close side panel"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5">
        {activeTab === "notes" ? (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateNote}
              className="space-y-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/70 p-3"
            >
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={`Note title (p. ${currentPage})`}
                className="input-field h-8 text-xs"
              />
              <textarea
                rows={3}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Write a study note..."
                className="textarea-field text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={linkToCurrentPage}
                    onChange={(e) => setLinkToCurrentPage(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Link to page {currentPage}
                </label>

                <button
                  type="submit"
                  disabled={saving || (!newTitle.trim() && !newContent.trim())}
                  className="btn-primary h-7 px-2.5 text-xs"
                >
                  <Plus size={12} />
                  Add
                </button>
              </div>
            </form>

            {notes.length > 0 ? (
              <div className="divide-y divide-[var(--border-default)] rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
                {notes.map((note) => (
                  <div key={note.id} className="p-3">
                    {editingId === note.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="input-field h-8 text-xs font-medium"
                        />
                        <textarea
                          rows={3}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="textarea-field text-xs"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="btn-secondary h-7 px-2.5 text-xs"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(note.id)}
                            className="btn-primary h-7 px-2.5 text-xs"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(note.id);
                              setEditTitle(note.title || "");
                              setEditContent(note.content || "");
                            }}
                            className="text-left text-xs font-semibold text-[var(--text-primary)] hover:underline hover:underline-offset-2"
                          >
                            {note.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteNote(note.id)}
                            className="rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-red-50 hover:text-[var(--danger)] dark:hover:bg-red-950/30"
                            aria-label="Delete note"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        {note.content && (
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-secondary)]">
                            {note.content}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                          <span>{formatRelativeDate(note.updatedAt)}</span>
                          {note.pageNumber && (
                            <button
                              type="button"
                              onClick={() => onJumpToPage?.(note.pageNumber)}
                              className="inline-flex items-center gap-0.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                            >
                              Page {note.pageNumber}
                              <ArrowUpRight size={11} />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No notes for this document yet.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => togglePageBookmark(pdfId, currentPage)}
              className="btn-secondary h-8 w-full text-xs"
            >
              <Bookmark size={13} />
              Bookmark Page {currentPage}
            </button>

            {pageBookmarks.length > 0 ? (
              <div className="divide-y divide-[var(--border-default)] rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
                {pageBookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center justify-between px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToPage?.(bm.pageNumber)}
                      className="flex flex-1 items-center gap-2 text-left text-xs font-medium text-[var(--text-primary)] hover:underline hover:underline-offset-2"
                    >
                      <Bookmark
                        size={13}
                        className="fill-current text-[var(--text-secondary)]"
                      />
                      <span>Page {bm.pageNumber}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBookmark(bm.id)}
                      className="rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-red-50 hover:text-[var(--danger)] dark:hover:bg-red-950/30"
                      aria-label={`Remove page ${bm.pageNumber} bookmark`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No bookmarked pages yet.
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
