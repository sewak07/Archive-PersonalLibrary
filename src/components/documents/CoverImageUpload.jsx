import { useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2, AlertCircle } from "lucide-react";
import {
  formatFileSize,
  validateCoverImageFile,
} from "../../utils/formatters.js";
import { useCoverImageUrl } from "../../hooks/useCoverImageUrl.js";

export default function CoverImageUpload({
  selectedFile = null,
  documentId = null,
  hasExistingCover = false,
  coverUpdatedAt = null,
  existingRemoved = false,
  disabled = false,
  onSelectFile,
  onRemove,
}) {
  const inputRef = useRef(null);
  const previewUrlRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localPreviewUrl, setLocalPreviewUrl] = useState(null);
  const [error, setError] = useState("");

  const existingCoverUrl = useCoverImageUrl(
    documentId,
    Boolean(hasExistingCover && !existingRemoved && !selectedFile),
    coverUpdatedAt
  );

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  async function handleFileCandidate(file) {
    if (!file || disabled) return;
    setError("");
    const check = await validateCoverImageFile(file);
    if (!check.valid) {
      setError(check.reason);
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextUrl;
    setLocalPreviewUrl(nextUrl);
    onSelectFile?.(file);
  }

  function handleRemoveClick() {
    if (disabled) return;
    setError("");
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setLocalPreviewUrl(null);
    onRemove?.();
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleFileCandidate(file);
    }
  }

  const activePreviewUrl = selectedFile ? localPreviewUrl : existingCoverUrl;
  const hasPreview = Boolean(activePreviewUrl);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="block text-xs font-medium text-[var(--text-secondary)]">
          Cover Image <span className="font-normal text-[var(--text-muted)]">(optional)</span>
        </label>
        {selectedFile && (
          <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {formatFileSize(selectedFile.size)}
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) handleFileCandidate(file);
        }}
      />

      {hasPreview ? (
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            if (!disabled) setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={handleDrop}
          className={`overflow-hidden rounded-lg border transition-colors ${
            dragActive
              ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20"
              : "border-[var(--border-strong)]"
          }`}
        >
          <div className="aspect-[16/9] max-h-40 w-full bg-[var(--bg-subtle)]">
            <img
              src={activePreviewUrl}
              alt="PDF cover preview"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2">
            <span className="truncate text-xs text-[var(--text-secondary)]">
              {selectedFile ? selectedFile.name : "Saved cover image"}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="btn-secondary h-7 px-2.5 text-xs"
              >
                <RefreshCw size={12} />
                Replace
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleRemoveClick}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--danger)] transition-colors hover:border-red-200 hover:bg-red-50 disabled:opacity-50 dark:hover:border-red-900/50 dark:hover:bg-red-950/30"
              >
                <Trash2 size={12} />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            if (!disabled) setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-between gap-3 rounded-lg border border-dashed px-3.5 py-3 transition-colors sm:flex-row ${
            dragActive
              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
              : "border-[var(--border-strong)] bg-[var(--bg-surface)]"
          }`}
        >
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--accent)]">
              <ImagePlus size={17} />
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-primary)]">
                Drag and drop a cover image
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                JPG, JPEG, PNG, or WEBP • max 10 MB
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="btn-secondary h-8 shrink-0 px-3 text-xs"
          >
            <ImagePlus size={13} />
            Upload Cover Image
          </button>
        </div>
      )}

      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--danger)]">
          <AlertCircle size={13} className="shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
