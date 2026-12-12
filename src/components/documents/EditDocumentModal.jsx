import { useEffect, useState } from "react";
import { X, Save } from "lucide-react";
import { PDF_CATEGORIES } from "../../services/database.js";
import { updateDocumentMetadata } from "../../services/documentService.js";
import { useApp } from "../../context/appContextValue.js";
import CoverImageUpload from "./CoverImageUpload.jsx";

function EditDocumentForm({ document, onClose }) {
  const { showToast } = useApp();
  const [title, setTitle] = useState(
    () => document.title || document.name || ""
  );
  const [category, setCategory] = useState(() =>
    PDF_CATEGORIES.includes(document.category) ? document.category : "Learning"
  );
  const [author, setAuthor] = useState(() => document.author || "");
  const [description, setDescription] = useState(
    () => document.description || ""
  );
  const [tags, setTags] = useState(() =>
    Array.isArray(document.tags) ? document.tags.join(", ") : ""
  );
  const [coverFile, setCoverFile] = useState(null);
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !saving) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Document title is required.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const coverAction = coverFile
        ? "replace"
        : coverRemoved
        ? "remove"
        : "keep";

      await updateDocumentMetadata(document.id, {
        title,
        category,
        author,
        description,
        tags,
        coverAction,
        coverFile,
      });
      showToast({
        type: "success",
        title: "Document updated",
        description: `Saved changes to "${title.trim()}".`,
      });
      onClose?.();
    } catch (err) {
      setError(err?.message || "Could not update document.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-doc-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-6 py-4">
          <h3
            id="edit-doc-title"
            className="text-lg font-semibold tracking-tight text-[var(--text-primary)]"
          >
            Edit Document Info
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Close edit dialog"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[var(--danger)] dark:border-red-900/50 dark:bg-red-950/30">
                {error}
              </p>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Document Title <span className="text-[var(--accent)]">*</span>
              </label>
              <input
                type="text"
                required
                disabled={saving}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Category <span className="text-[var(--accent)]">*</span>
                </label>
                <select
                  disabled={saving}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field"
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
                  Author
                </label>
                <input
                  type="text"
                  disabled={saving}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Author name"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                disabled={saving}
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. research, textbook, machine learning"
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Description
              </label>
              <textarea
                rows={3}
                disabled={saving}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summary or reading context..."
                className="textarea-field"
              />
            </div>

            <CoverImageUpload
              selectedFile={coverFile}
              documentId={document.id}
              hasExistingCover={Boolean(document.hasCover)}
              coverUpdatedAt={document.coverUpdatedAt}
              existingRemoved={coverRemoved}
              disabled={saving}
              onSelectFile={(file) => {
                setCoverFile(file);
                setCoverRemoved(false);
              }}
              onRemove={() => {
                setCoverFile(null);
                setCoverRemoved(true);
              }}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--border-default)] bg-[var(--bg-subtle)] px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              <Save size={15} />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EditDocumentModal({ document, onClose }) {
  if (!document) return null;
  return (
    <EditDocumentForm
      key={document.id}
      document={document}
      onClose={onClose}
    />
  );
}
