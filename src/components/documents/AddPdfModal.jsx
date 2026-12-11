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
              ? `"${saved[0].title}" added to your library`
              : `${saved.length} PDFs added to your library`,
          description: "Stored locally in IndexedDB for offline reading.",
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-pdf-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#eae6dd] bg-white shadow-2xl dark:border-[#312e29] dark:bg-[#201e1b]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#eae6dd] px-5 py-4 sm:px-7 dark:border-[#312e29]">
          <div>
            <h2
              id="add-pdf-modal-title"
              className="font-serif text-2xl font-medium text-[#26241f] dark:text-[#efeae2]"
            >
              Add PDFs to Library
            </h2>
            <p className="mt-0.5 text-xs text-[#68645c] dark:text-[#b5afa4]">
              Files are saved privately in your browser&apos;s IndexedDB and work offline.
            </p>
          </div>
          <button
            type="button"
            onClick={closeUploadModal}
            disabled={uploading}
            className="rounded-lg p-2 text-[#938e84] transition hover:bg-[#f3efe7] hover:text-[#26241f] disabled:opacity-50 dark:hover:bg-[#292622] dark:hover:text-[#efeae2]"
            aria-label="Close upload modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable body */}
        <form
          onSubmit={handleSaveAll}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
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
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
                dragActive
                  ? "border-[#a65e3b] bg-[#f7efe9] dark:border-[#c8764f] dark:bg-[#2b211b]"
                  : "border-[#dcd6ca] bg-[#faf8f4] hover:border-[#a65e3b]/70 hover:bg-[#f5f1ea] dark:border-[#38342e] dark:bg-[#191715] dark:hover:border-[#c8764f]/60"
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
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f2e8df] text-[#a65e3b] dark:bg-[#2d231c] dark:text-[#c8764f]">
                <Upload size={22} />
              </div>
              <p className="text-sm font-medium text-[#26241f] dark:text-[#efeae2]">
                Drop PDF files here, or{" "}
                <span className="text-[#a65e3b] underline underline-offset-2 dark:text-[#c8764f]">
                  browse from your device
                </span>
              </p>
              <p className="mt-1 text-xs text-[#938e84]">
                Select one or multiple `.pdf` documents (up to 250 MB per file)
              </p>
            </div>

            {validationErrors.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300">
                <div className="flex items-start gap-2.5">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <ul className="space-y-1 text-xs sm:text-sm">
                    {validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {uploading && progress && (
              <div className="rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-4 dark:border-[#312e29] dark:bg-[#191715]">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#26241f] dark:text-[#efeae2]">
                  <span className="flex items-center gap-2 truncate">
                    <LoaderCircle
                      size={15}
                      className="animate-spin text-[#a65e3b] dark:text-[#c8764f]"
                    />
                    Saving {progress.current} of {progress.total}:{" "}
                    <span className="truncate font-normal text-[#68645c] dark:text-[#b5afa4]">
                      {progress.currentTitle}
                    </span>
                  </span>
                  <span>{progress.percentage}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#e8e2d7] dark:bg-[#2f2c27]">
                  <div
                    className="h-full rounded-full bg-[#a65e3b] transition-all duration-300 dark:bg-[#c8764f]"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
              </div>
            )}

            {queuedItems.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#68645c] dark:text-[#b5afa4]">
                    Selected Files ({queuedItems.length} •{" "}
                    {formatFileSize(totalQueueSize)})
                  </p>
                  {queuedItems.length > 1 && (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-[#938e84]">Set all category:</span>
                      {PDF_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          disabled={uploading}
                          onClick={() => applyCategoryToAll(cat)}
                          className="rounded-md border border-[#eae6dd] px-2 py-1 text-xs text-[#68645c] transition hover:border-[#a65e3b] hover:text-[#a65e3b] dark:border-[#312e29] dark:text-[#b5afa4]"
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
                      className="rounded-xl border border-[#eae6dd] bg-[#faf8f4]/70 p-4 dark:border-[#312e29] dark:bg-[#191715]"
                    >
                      <div className="mb-3 flex items-center justify-between gap-3 border-b border-[#eae6dd] pb-3 dark:border-[#2e2b26]">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f2e8df] text-[#a65e3b] dark:bg-[#2d231c] dark:text-[#c8764f]">
                            <FileText size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#26241f] dark:text-[#efeae2]">
                              {item.file.name}
                            </p>
                            <p className="text-xs text-[#938e84]">
                              #{idx + 1} • {formatFileSize(item.file.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.localId)}
                          disabled={uploading}
                          className="rounded-lg p-1.5 text-[#938e84] transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          title="Remove from upload queue"
                          aria-label={`Remove ${item.file.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
                            Document Title <span className="text-[#a65e3b]">*</span>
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
                            className="w-full rounded-lg border border-[#dfd9ce] bg-white px-3 py-2 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
                            Category <span className="text-[#a65e3b]">*</span>
                          </label>
                          <select
                            required
                            disabled={uploading}
                            value={item.category}
                            onChange={(e) =>
                              updateItem(item.localId, "category", e.target.value)
                            }
                            className="w-full rounded-lg border border-[#dfd9ce] bg-white px-3 py-2 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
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
                            className="w-full rounded-lg border border-[#dfd9ce] bg-white px-3 py-2 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
                            Tags (comma-separated, optional)
                          </label>
                          <input
                            type="text"
                            disabled={uploading}
                            value={item.tags}
                            onChange={(e) =>
                              updateItem(item.localId, "tags", e.target.value)
                            }
                            placeholder="e.g. algorithms, reference"
                            className="w-full rounded-lg border border-[#dfd9ce] bg-white px-3 py-2 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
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
                            placeholder="Short note about this PDF"
                            className="w-full rounded-lg border border-[#dfd9ce] bg-white px-3 py-2 text-sm text-[#26241f] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
                          />
                        </div>

                        <div className="sm:col-span-2 pt-1">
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

          <div className="flex flex-col-reverse items-center justify-between gap-3 border-t border-[#eae6dd] bg-[#faf8f4] px-5 py-4 sm:flex-row sm:px-7 dark:border-[#312e29] dark:bg-[#191715]">
            <p className="text-xs text-[#938e84]">
              {queuedItems.length > 0
                ? `Ready to store ${queuedItems.length} PDF${queuedItems.length > 1 ? "s" : ""} locally`
                : "Select at least one PDF to continue"}
            </p>
            <div className="flex w-full gap-2.5 sm:w-auto">
              <button
                type="button"
                onClick={closeUploadModal}
                disabled={uploading}
                className="flex-1 rounded-xl border border-[#dfd9ce] bg-white px-4 py-2.5 text-sm font-medium text-[#68645c] transition hover:bg-[#f3efe7] disabled:opacity-50 sm:flex-none dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#b5afa4] dark:hover:bg-[#292622]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={queuedItems.length === 0 || uploading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#a65e3b] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
              >
                {uploading ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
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
