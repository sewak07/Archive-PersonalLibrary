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

  // Revoke any active local preview Object URL when component unmounts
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
        <label className="block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
          Cover Image (optional)
        </label>
        {selectedFile && (
          <span className="text-[11px] text-[#938e84]">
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
          className={`group relative overflow-hidden rounded-xl border transition ${
            dragActive
              ? "border-[#a65e3b] ring-2 ring-[#a65e3b]/30 dark:border-[#c8764f]"
              : "border-[#dfd9ce] dark:border-[#34302a]"
          }`}
        >
          <div className="aspect-[16/9] max-h-44 w-full bg-[#f5f1ea] dark:bg-[#191715]">
            <img
              src={activePreviewUrl}
              alt="PDF cover preview"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eae6dd] bg-white px-3 py-2 dark:border-[#312e29] dark:bg-[#201e1b]">
            <span className="truncate text-xs text-[#68645c] dark:text-[#b5afa4]">
              {selectedFile ? selectedFile.name : "Saved cover image"}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dfd9ce] bg-[#faf8f4] px-2.5 py-1 text-xs font-medium text-[#26241f] transition hover:border-[#a65e3b] hover:text-[#a65e3b] disabled:opacity-50 dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
              >
                <RefreshCw size={12} />
                Replace
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleRemoveClick}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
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
          className={`flex flex-col items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 transition sm:flex-row ${
            dragActive
              ? "border-[#a65e3b] bg-[#f7efe9] dark:border-[#c8764f] dark:bg-[#2b211b]"
              : "border-[#dcd6ca] bg-white hover:border-[#a65e3b]/60 dark:border-[#34302a] dark:bg-[#201e1b]"
          }`}
        >
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f3e7dc] text-[#a65e3b] dark:bg-[#2d221b] dark:text-[#c8764f]">
              <ImagePlus size={19} />
            </div>
            <div>
              <p className="text-xs font-medium text-[#26241f] dark:text-[#efeae2]">
                Drag & drop a cover image here
              </p>
              <p className="text-[11px] text-[#938e84]">
                JPG, JPEG, PNG, or WEBP • up to 10 MB
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#dfd9ce] bg-[#faf8f4] px-3 py-1.5 text-xs font-medium text-[#26241f] transition hover:border-[#a65e3b] hover:text-[#a65e3b] disabled:opacity-50 dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
          >
            <ImagePlus size={14} />
            Upload Cover Image
          </button>
        </div>
      )}

      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
          <AlertCircle size={13} className="shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
