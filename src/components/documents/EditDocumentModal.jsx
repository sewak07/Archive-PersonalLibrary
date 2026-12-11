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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-doc-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#eae6dd] bg-white p-6 shadow-xl dark:border-[#312e29] dark:bg-[#201e1b]">
        <div className="mb-5 flex items-center justify-between">
          <h3
            id="edit-doc-title"
            className="font-serif text-2xl font-medium text-[#26241f] dark:text-[#efeae2]"
          >
            Edit Document Info
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-[#938e84] transition hover:bg-[#f3efe7] dark:hover:bg-[#292622]"
            aria-label="Close edit dialog"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
              Document Title <span className="text-[#a65e3b]">*</span>
            </label>
            <input
              type="text"
              required
              disabled={saving}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[#dfd9ce] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
                Category <span className="text-[#a65e3b]">*</span>
              </label>
              <select
                disabled={saving}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#dfd9ce] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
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
                Author
              </label>
              <input
                type="text"
                disabled={saving}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author name"
                className="w-full rounded-xl border border-[#dfd9ce] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              disabled={saving}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. research, textbook, machine learning"
              className="w-full rounded-xl border border-[#dfd9ce] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
              Description
            </label>
            <textarea
              rows={3}
              disabled={saving}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summary or reading context..."
              className="w-full rounded-xl border border-[#dfd9ce] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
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

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-[#eae6dd] px-4 py-2.5 text-sm font-medium text-[#68645c] transition hover:bg-[#f3efe7] dark:border-[#312e29] dark:text-[#b5afa4] dark:hover:bg-[#292622]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-[#a65e3b] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] disabled:opacity-50 dark:bg-[#c8764f]"
            >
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
