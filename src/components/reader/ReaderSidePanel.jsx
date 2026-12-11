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
  const [activeTab, setActiveTab] = useState("notes"); // "notes" | "bookmarks"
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
    <aside className="flex h-full w-full flex-col border-l border-[#eae6dd] bg-white sm:w-88 dark:border-[#2e2b26] dark:bg-[#201e1b]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#eae6dd] px-4 py-3 dark:border-[#2e2b26]">
        <div className="flex gap-1 rounded-xl bg-[#f4f0e8] p-1 dark:bg-[#161513]">
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "notes"
                ? "bg-white text-[#26241f] shadow-xs dark:bg-[#2a2621] dark:text-[#efeae2]"
                : "text-[#68645c] dark:text-[#b5afa4]"
            }`}
          >
            <NotebookPen size={14} />
            Notes ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("bookmarks")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "bookmarks"
                ? "bg-white text-[#26241f] shadow-xs dark:bg-[#2a2621] dark:text-[#efeae2]"
                : "text-[#68645c] dark:text-[#b5afa4]"
            }`}
          >
            <Bookmark size={14} />
            Pages ({pageBookmarks.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#938e84] transition hover:bg-[#f3efe7] dark:hover:bg-[#292622]"
          aria-label="Close side panel"
        >
          <X size={17} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "notes" ? (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateNote}
              className="space-y-2.5 rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-3 dark:border-[#312e29] dark:bg-[#191715]"
            >
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={`Note title (e.g. Key idea on p.${currentPage})`}
                className="w-full rounded-lg border border-[#dfd9ce] bg-white px-3 py-1.5 text-xs text-[#26241f] outline-none focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2]"
              />
              <textarea
                rows={3}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Write a study note..."
                className="w-full rounded-lg border border-[#dfd9ce] bg-white px-3 py-2 text-xs text-[#26241f] outline-none focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2]"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#68645c] dark:text-[#b5afa4]">
                  <input
                    type="checkbox"
                    checked={linkToCurrentPage}
                    onChange={(e) => setLinkToCurrentPage(e.target.checked)}
                    className="accent-[#a65e3b]"
                  />
                  Link to page {currentPage}
                </label>

                <button
                  type="submit"
                  disabled={saving || (!newTitle.trim() && !newContent.trim())}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#a65e3b] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#8d4d2f] disabled:opacity-50 dark:bg-[#c8764f]"
                >
                  <Plus size={13} />
                  Add Note
                </button>
              </div>
            </form>

            {notes.length > 0 ? (
              <div className="space-y-2.5">
                {notes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl border border-[#eae6dd] bg-white p-3 dark:border-[#312e29] dark:bg-[#1b1917]"
                  >
                    {editingId === note.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg border border-[#dfd9ce] bg-[#faf8f4] px-2.5 py-1 text-xs font-medium dark:border-[#34302a] dark:bg-[#201e1b]"
                        />
                        <textarea
                          rows={3}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="w-full rounded-lg border border-[#dfd9ce] bg-[#faf8f4] px-2.5 py-1.5 text-xs dark:border-[#34302a] dark:bg-[#201e1b]"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-md px-2 py-1 text-xs text-[#68645c] hover:bg-[#f3efe7]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(note.id)}
                            className="rounded-md bg-[#a65e3b] px-2.5 py-1 text-xs font-medium text-white"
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
                            className="text-left text-xs font-semibold text-[#26241f] hover:text-[#a65e3b] dark:text-[#efeae2]"
                          >
                            {note.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteNote(note.id)}
                            className="rounded p-1 text-[#938e84] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                            aria-label="Delete note"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        {note.content && (
                          <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-[#68645c] dark:text-[#b5afa4]">
                            {note.content}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#938e84]">
                          <span>{formatRelativeDate(note.updatedAt)}</span>
                          {note.pageNumber && (
                            <button
                              type="button"
                              onClick={() => onJumpToPage?.(note.pageNumber)}
                              className="inline-flex items-center gap-0.5 font-medium text-[#a65e3b] hover:underline dark:text-[#c8764f]"
                            >
                              Page {note.pageNumber}
                              <ArrowUpRight size={12} />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-[#938e84]">
                No notes for this document yet.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => togglePageBookmark(pdfId, currentPage)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#dfd9ce] bg-[#faf8f4] px-3 py-2 text-xs font-medium text-[#26241f] transition hover:border-[#a65e3b] hover:text-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            >
              <Bookmark size={14} />
              Toggle Bookmark for Page {currentPage}
            </button>

            {pageBookmarks.length > 0 ? (
              pageBookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="flex items-center justify-between rounded-xl border border-[#eae6dd] bg-white px-3 py-2.5 dark:border-[#312e29] dark:bg-[#1b1917]"
                >
                  <button
                    type="button"
                    onClick={() => onJumpToPage?.(bm.pageNumber)}
                    className="flex flex-1 items-center gap-2 text-left text-xs font-medium text-[#26241f] hover:text-[#a65e3b] dark:text-[#efeae2]"
                  >
                    <Bookmark
                      size={14}
                      className="fill-current text-[#a65e3b] dark:text-[#c8764f]"
                    />
                    <span>Page {bm.pageNumber}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBookmark(bm.id)}
                    className="rounded p-1 text-[#938e84] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    aria-label={`Remove page ${bm.pageNumber} bookmark`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-[#938e84]">
                No bookmarked pages yet. Bookmark any page while reading.
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
