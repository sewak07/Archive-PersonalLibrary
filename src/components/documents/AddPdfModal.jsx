import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Upload,
  X,
  Trash2,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { PDF_CATEGORIES } from "../../services/database.js";
import { uploadMultiplePdfItems } from "../../services/documentService.js";
import {
  formatFileSize,
  stripPdfExtension,
  validatePdfFile,
} from "../../utils/formatters.js";
import { useApp } from "../../context/appContextValue.js";
import CoverImageUpload from "./CoverImageUpload.jsx";

function AddPdfModalContent({
  defaultUploadCategory,
  closeUploadModal,
  showToast,
}) {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [queuedItems, setQueuedItems] = useState([]);
  const [validationErrors, setValidationErrors] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape" && !uploading) {
        closeUploadModal();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [uploading, closeUploadModal]);

  async function handleFilesAdded(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const errors = [];
    const validNewItems = [];
    const fallbackCategory = PDF_CATEGORIES.includes(defaultUploadCategory)
      ? defaultUploadCategory
      : "Learning";

    for (const file of files) {
      const check = await validatePdfFile(file);
      if (!check.valid) {
        errors.push(check.reason);
        continue;
      }

      const duplicateInQueue = queuedItems.some(
        (item) =>
          item.file.name === file.name &&
          item.file.size === file.size &&
          item.file.lastModified === file.lastModified
      );
      if (duplicateInQueue) continue;

      validNewItems.push({
        localId: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        file,
        title: stripPdfExtension(file.name) || "Untitled PDF",
        category: fallbackCategory,
        author: "",
        description: "",
        tags: "",
        coverFile: null,
      });
    }

    setValidationErrors(errors);
    if (validNewItems.length > 0) {
      setQueuedItems((prev) => [...prev, ...validNewItems]);
    }
  }

  function updateItem(localId, field, value) {
    setQueuedItems((prev) =>
      prev.map((item) =>
        item.localId === localId ? { ...item, [field]: value } : item
      )
    );
  }

  function removeItem(localId) {
    setQueuedItems((prev) => prev.filter((item) => item.localId !== localId));
  }

  function applyCategoryToAll(category) {
    setQueuedItems((prev) => prev.map((item) => ({ ...item, category })));
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (uploading) return;
    handleFilesAdded(e.dataTransfer?.files);
  }

  async function handleSaveAll(e) {
    e.preventDefault();
    if (queuedItems.length === 0 || uploading) return;

    const missingTitle = queuedItems.find((item) => !item.title.trim());
    if (missingTitle) {
      setValidationErrors(["Every PDF requires a document title."]);
      return;
    }

    setValidationErrors([]);
    setUploading(true);
    setProgress({
      current: 0,
      total: queuedItems.length,
      percentage: 0,
      currentTitle: queuedItems[0].title,
    });

    try {
      const { saved, failed } = await uploadMultiplePdfItems(
        queuedItems,
        (state) => setProgress(state)
      );

      if (failed.length > 0) {
        setValidationErrors(failed.map((f) => f.error));
        const failedIds = new Set(failed.map((f) => f.item.localId));
        setQueuedItems((prev) =>
          prev.filter((item) => failedIds.has(item.localId))
        );
        if (saved.length > 0) {
          showToast({
            type: "info",
            title: `Saved ${saved.length} document${saved.length > 1 ? "s" : ""}`,
            description: `${failed.length} file${failed.length > 1 ? "s" : ""} could not be saved.`,
          });
        }
      } else {
        showToast({
          type: "success",
          title:
            saved.length === 1
              ? `Added "${saved[0].title}"`
              : `Added ${saved.length} PDFs`,
          description: "Stored locally in IndexedDB.",
        });
        closeUploadModal();
      }
    } catch (error) {
      setValidationErrors([
        error?.message || "An unexpected error occurred while saving PDFs.",
      ]);
    } finally {
      setUploading(false);
    }
  }

  const totalQueueSize = queuedItems.reduce(
    (sum, item) => sum + (item.file?.size || 0),
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-pdf-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-6 py-4">
          <div>
            <h2
              id="add-pdf-modal-title"
              className="text-lg font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Add PDFs
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Documents are stored locally on your device for offline access.
            </p>
          </div>
          <button
            type="button"
            onClick={closeUploadModal}
            disabled={uploading}
            className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-50"
            aria-label="Close upload modal"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSaveAll}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Dropzone */}
            <div
              onDragEnter={(e) => {
                e.preventDefault();
                if (!uploading) setDragActive(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploading) setDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragActive(false);
              }}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !uploading) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-7 text-center transition-colors ${
                dragActive
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--text-muted)]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesAdded(e.target.files);
                  e.target.value = "";
                }}
              />
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--accent)]">
                <Upload size={18} />
              </div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Drop PDF files here, or{" "}
                <span className="text-[var(--accent)] underline underline-offset-2">
                  browse device
                </span>
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Select one or more .pdf files (up to 250 MB each)
              </p>
            </div>

            {validationErrors.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[var(--danger)] dark:border-red-900/50 dark:bg-red-950/30">
                <div className="flex items-start gap-2">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <ul className="space-y-1">
                    {validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {uploading && progress && (
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-primary)]">
                  <span className="flex items-center gap-2 truncate">
                    <LoaderCircle
                      size={14}
                      className="animate-spin text-[var(--accent)]"
                    />
                    Saving {progress.current} of {progress.total}:{" "}
                    <span className="truncate font-normal text-[var(--text-secondary)]">
                      {progress.currentTitle}
                    </span>
                  </span>
                  <span className="tabular-nums">{progress.percentage}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border-default)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-200"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
              </div>
            )}

            {queuedItems.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                    {queuedItems.length} file{queuedItems.length > 1 ? "s" : ""} selected •{" "}
                    {formatFileSize(totalQueueSize)}
                  </p>
                  {queuedItems.length > 1 && (
                    <div className="flex items-center gap-1 text-xs">
                      <span className="mr-1 text-[var(--text-muted)]">
                        Set all:
                      </span>
                      {PDF_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          disabled={uploading}
                          onClick={() => applyCategoryToAll(cat)}
                          className="rounded border border-[var(--border-default)] px-2 py-0.5 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {queuedItems.map((item, idx) => (
                    <div
                      key={item.localId}
                      className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-canvas)] p-4"
                    >
                      <div className="mb-3.5 flex items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--accent)]">
                            <FileText size={16} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                              {item.file.name}
                            </p>
                            <p className="text-xs tabular-nums text-[var(--text-muted)]">
                              #{idx + 1} • {formatFileSize(item.file.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.localId)}
                          disabled={uploading}
                          className="rounded-md p-1.5 text-[var(--text-muted)] transition-colors hover:bg-red-50 hover:text-[var(--danger)] disabled:opacity-40 dark:hover:bg-red-950/30"
                          title="Remove from upload queue"
                          aria-label={`Remove ${item.file.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Document Title{" "}
                            <span className="text-[var(--accent)]">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            disabled={uploading}
                            value={item.title}
                            onChange={(e) =>
                              updateItem(item.localId, "title", e.target.value)
                            }
                            placeholder="Enter document title"
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Category{" "}
                            <span className="text-[var(--accent)]">*</span>
                          </label>
                          <select
                            required
                            disabled={uploading}
                            value={item.category}
                            onChange={(e) =>
                              updateItem(
                                item.localId,
                                "category",
                                e.target.value
                              )
                            }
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
                            Author (optional)
                          </label>
                          <input
                            type="text"
                            disabled={uploading}
                            value={item.author}
                            onChange={(e) =>
                              updateItem(item.localId, "author", e.target.value)
                            }
                            placeholder="e.g. Donald Knuth"
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Tags (comma-separated)
                          </label>
                          <input
                            type="text"
                            disabled={uploading}
                            value={item.tags}
                            onChange={(e) =>
                              updateItem(item.localId, "tags", e.target.value)
                            }
                            placeholder="e.g. algorithms, reference"
                            className="input-field"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Description (optional)
                          </label>
                          <input
                            type="text"
                            disabled={uploading}
                            value={item.description}
                            onChange={(e) =>
                              updateItem(
                                item.localId,
                                "description",
                                e.target.value
                              )
                            }
                            placeholder="Short description"
                            className="input-field"
                          />
                        </div>

                        <div className="pt-1 sm:col-span-2">
                          <CoverImageUpload
                            selectedFile={item.coverFile}
                            disabled={uploading}
                            onSelectFile={(coverFile) =>
                              updateItem(item.localId, "coverFile", coverFile)
                            }
                            onRemove={() =>
                              updateItem(item.localId, "coverFile", null)
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-[var(--border-default)] bg-[var(--bg-subtle)] px-6 py-3.5 sm:flex-row">
            <p className="text-xs text-[var(--text-muted)]">
              {queuedItems.length > 0
                ? `Ready to save ${queuedItems.length} PDF${queuedItems.length > 1 ? "s" : ""}`
                : "Select at least one PDF to save"}
            </p>
            <div className="flex w-full gap-2 sm:w-auto">
              <button
                type="button"
                onClick={closeUploadModal}
                disabled={uploading}
                className="btn-secondary flex-1 sm:flex-none"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={queuedItems.length === 0 || uploading}
                className="btn-primary flex-1 sm:flex-none"
              >
                {uploading ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    Save to Library
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AddPdfModal() {
  const {
    uploadModalOpen,
    defaultUploadCategory,
    closeUploadModal,
    showToast,
  } = useApp();

  if (!uploadModalOpen) return null;

  return (
    <AddPdfModalContent
      defaultUploadCategory={defaultUploadCategory}
      closeUploadModal={closeUploadModal}
      showToast={showToast}
    />
  );
}
