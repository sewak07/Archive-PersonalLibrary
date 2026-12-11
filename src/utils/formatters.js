export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(exponent === 0 ? 0 : value >= 10 ? 1 : 2)} ${units[exponent]}`;
}

export function formatDate(value, options = {}) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  }).format(date);
}

export function formatRelativeDate(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
}

export function stripPdfExtension(filename = "") {
  return filename
    .replace(/\.pdf$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseTags(input) {
  if (Array.isArray(input)) {
    return [...new Set(input.map((t) => String(t).trim()).filter(Boolean))];
  }
  if (typeof input !== "string") return [];
  return [
    ...new Set(
      input
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    ),
  ];
}

export function sanitizeFilename(name = "document") {
  let result = "";
  for (const ch of String(name)) {
    const code = ch.charCodeAt(0);
    if (code < 32 || '<>:"/\\|?*'.includes(ch)) {
      result += "_";
    } else {
      result += ch;
    }
  }
  return result.replace(/\s+/g, " ").trim() || "document";
}

export const MAX_PDF_FILE_SIZE = 250 * 1024 * 1024; // 250 MB per file

export async function validatePdfFile(file) {
  if (!file) {
    return { valid: false, reason: "No file provided." };
  }

  const isPdfMime =
    file.type === "application/pdf" || file.type === "application/x-pdf";
  const hasPdfExt = /\.pdf$/i.test(file.name || "");

  if (!isPdfMime && !hasPdfExt) {
    return {
      valid: false,
      reason: `"${file.name}" is not a PDF file.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      reason: `"${file.name}" is empty (0 bytes).`,
    };
  }

  if (file.size > MAX_PDF_FILE_SIZE) {
    return {
      valid: false,
      reason: `"${file.name}" exceeds the ${formatFileSize(MAX_PDF_FILE_SIZE)} single-file limit.`,
    };
  }

  // Verify PDF magic header (%PDF-) in the first 1024 bytes
  try {
    const slice = file.slice(0, 1024);
    const buffer = await slice.arrayBuffer();
    const header = new TextDecoder("ascii").decode(buffer);
    if (!header.includes("%PDF-")) {
      return {
        valid: false,
        reason: `"${file.name}" does not appear to be a valid PDF document.`,
      };
    }
  } catch {
    return {
      valid: false,
      reason: `Unable to read "${file.name}" from disk.`,
    };
  }

  return { valid: true };
}

export const MAX_COVER_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB max per cover image

const ALLOWED_COVER_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export async function validateCoverImageFile(file) {
  if (!file) {
    return { valid: false, reason: "No image file provided." };
  }

  const mime = (file.type || "").toLowerCase();
  const hasAllowedExt = /\.(jpe?g|png|webp)$/i.test(file.name || "");

  if (!ALLOWED_COVER_MIME.has(mime) && !hasAllowedExt) {
    return {
      valid: false,
      reason: `"${file.name}" is not a supported image. Please use JPG, JPEG, PNG, or WEBP.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      reason: `"${file.name}" is empty (0 bytes).`,
    };
  }

  if (file.size > MAX_COVER_IMAGE_SIZE) {
    return {
      valid: false,
      reason: `"${file.name}" exceeds the ${formatFileSize(MAX_COVER_IMAGE_SIZE)} cover image size limit.`,
    };
  }

  // Verify image magic bytes (JPEG, PNG, or WEBP RIFF)
  try {
    const buffer = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng =
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    const isWebp =
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;

    if (!isJpeg && !isPng && !isWebp) {
      return {
        valid: false,
        reason: `"${file.name}" does not appear to be a valid JPG, PNG, or WEBP image.`,
      };
    }

    const resolvedMime = isJpeg
      ? "image/jpeg"
      : isPng
      ? "image/png"
      : "image/webp";

    return { valid: true, mimeType: resolvedMime };
  } catch {
    return {
      valid: false,
      reason: `Unable to read "${file.name}" from disk.`,
    };
  }
}
