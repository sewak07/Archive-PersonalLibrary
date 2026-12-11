import { useEffect, useState } from "react";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import { deleteDocument } from "../../services/documentService.js";
import { getNotesForDocument } from "../../services/noteService.js";
import { useApp } from "../../context/appContextValue.js";

function DeleteDocumentDialogContent({ document, onClose }) {
  const { showToast } = useApp();
  const [linkedNotesCount, setLinkedNotesCount] = useState(0);
  const [deleteLinkedNotes, setDeleteLinkedNotes] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getNotesForDocument(document.id).then((notes) => {
      if (active) setLinkedNotesCount(notes.length);
    });
    return () => {
      active = false;
    };
  }, [document.id]);

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await deleteDocument(document.id, { deleteNotes: deleteLinkedNotes });
      showToast({
        type: "success",
        title: "Document removed",
        description: `"${document.title}" and its reading data were deleted.`,
      });
      onClose?.();
    } catch (err) {
      showToast({
        type: "error",
        title: "Delete failed",
        description: err?.message || "Could not delete document.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <ConfirmDialog
      open
      destructive
      loading={deleting}
      title="Delete PDF from library?"
      description={`Permanently remove "${document.title}"? This deletes the local PDF file, cover image, reading progress, and bookmarks from this device.`}
      confirmLabel="Delete Document"
      onConfirm={handleConfirmDelete}
      onCancel={onClose}
    >
      {linkedNotesCount > 0 && (
        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={deleteLinkedNotes}
            onChange={(e) => setDeleteLinkedNotes(e.target.checked)}
            className="mt-0.5 accent-[var(--accent)]"
          />
          <span>
            Also delete {linkedNotesCount} linked note
            {linkedNotesCount > 1 ? "s" : ""} (uncheck to keep notes as
            unlinked general notes).
          </span>
        </label>
      )}
    </ConfirmDialog>
  );
}

export default function DeleteDocumentDialog({ document, onClose }) {
  if (!document) return null;
  return (
    <DeleteDocumentDialogContent
      key={document.id}
      document={document}
      onClose={onClose}
    />
  );
}
