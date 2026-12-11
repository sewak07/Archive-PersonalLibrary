import {
  db,
  PDF_CATEGORIES,
  isQuotaExceededError,
  getStorageEstimate,
  requestPersistentStorage,
} from "./database.js";
import {
  parseTags,
  sanitizeFilename,
  stripPdfExtension,
  validateCoverImageFile,
  validatePdfFile,
} from "../utils/formatters.js";

function toDocId(id) {
  const num = Number(id);
  return Number.isNaN(num) ? id : num;
}

async function prepareCoverBlob(coverFile) {
  if (!coverFile) return null;
  const coverValidation = await validateCoverImageFile(coverFile);
  if (!coverValidation.valid) {
    throw new Error(coverValidation.reason);
  }
  try {
    const buffer = await coverFile.arrayBuffer();
    return {
      blob: new Blob([buffer], { type: coverValidation.mimeType }),
      mimeType: coverValidation.mimeType,
    };
  } catch (error) {
    throw new Error(`Could not read cover image "${coverFile.name}".`, {
      cause: error,
    });
  }
}

export async function addPdfDocument({
  file,
  title,
  category,
  author = "",
  description = "",
  tags = [],
  coverFile = null,
}) {
  const validation = await validatePdfFile(file);
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  const preparedCover = await prepareCoverBlob(coverFile);

  const normalizedCategory = PDF_CATEGORIES.includes(category)
    ? category
    : "Learning";
  const cleanTitle =
    (title || "").trim() || stripPdfExtension(file.name) || "Untitled PDF";
  const normalizedTags = parseTags(tags);
  const now = new Date().toISOString();

  // Check available storage before writing blobs when estimate is supported
  const totalBytesNeeded = file.size + (preparedCover?.blob.size || 0);
  const estimate = await getStorageEstimate();
  if (estimate.supported && estimate.quota > 0) {
    const remaining = estimate.quota - estimate.usage;
    if (totalBytesNeeded > remaining) {
      throw new Error(
        `Not enough browser storage remaining for "${cleanTitle}". Try removing unused documents or exporting a backup first.`
      );
    }
  }

  let pdfBlob;
  try {
    const buffer = await file.arrayBuffer();
    pdfBlob = new Blob([buffer], { type: "application/pdf" });
  } catch (error) {
    throw new Error(`Could not read "${file.name}". Please try selecting it again.`, {
      cause: error,
    });
  }

  await requestPersistentStorage();

  try {
    const id = await db.transaction(
      "rw",
      db.documents,
      db.documentFiles,
      db.documentCovers,
      async () => {
        const docId = await db.documents.add({
          title: cleanTitle,
          name: cleanTitle,
          category: normalizedCategory,
          author: author.trim(),
          description: description.trim(),
          tags: normalizedTags,
          fileSize: pdfBlob.size,
          originalFilename: file.name || `${sanitizeFilename(cleanTitle)}.pdf`,
          hasCover: Boolean(preparedCover),
          coverUpdatedAt: preparedCover ? now : null,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: null,
        });

        await db.documentFiles.put({
          documentId: docId,
          blob: pdfBlob,
          mimeType: "application/pdf",
          fileSize: pdfBlob.size,
          updatedAt: now,
        });

        if (preparedCover) {
          await db.documentCovers.put({
            documentId: docId,
            blob: preparedCover.blob,
            mimeType: preparedCover.mimeType,
            fileSize: preparedCover.blob.size,
            updatedAt: now,
          });
        }

        return docId;
      }
    );

    return await db.documents.get(id);
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(
        `Storage quota reached while saving "${cleanTitle}". Please free up storage space in Settings.`,
        { cause: error }
      );
    }
    throw new Error(
      error?.message || `Failed to store "${cleanTitle}" in local IndexedDB.`,
      { cause: error }
    );
  }
}

export async function uploadMultiplePdfItems(items, onProgress) {
  const total = items.length;
  const saved = [];
  const failed = [];

  for (let i = 0; i < total; i++) {
    const item = items[i];
    onProgress?.({
      current: i + 1,
      total,
      percentage: Math.round((i / Math.max(total, 1)) * 100),
      currentTitle: item.title || item.file?.name || "Document",
    });

    try {
      const doc = await addPdfDocument(item);
      saved.push(doc);
    } catch (error) {
      failed.push({
        item,
        error: error?.message || "Upload failed.",
      });
    }

    onProgress?.({
      current: i + 1,
      total,
      percentage: Math.round(((i + 1) / Math.max(total, 1)) * 100),
      currentTitle: item.title || item.file?.name || "Document",
    });
  }

  return { saved, failed };
}

export async function getAllDocuments() {
  const docs = await db.documents.toArray();
  return docs.sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );
}

export async function getDocumentsWithLibraryState() {
  const [docs, progressList, bookmarks] = await Promise.all([
    db.documents.toArray(),
    db.readingProgress.toArray(),
    db.bookmarks.toArray(),
  ]);

  const progressMap = new Map(
    progressList.map((p) => [String(p.pdfId), p])
  );
  const docBookmarkSet = new Set(
    bookmarks
      .filter((b) => (b.pageNumber ?? 0) === 0)
      .map((b) => String(b.pdfId))
  );
  const pageBookmarkCounts = new Map();
  for (const b of bookmarks) {
    if ((b.pageNumber ?? 0) > 0) {
      const key = String(b.pdfId);
      pageBookmarkCounts.set(key, (pageBookmarkCounts.get(key) || 0) + 1);
    }
  }

  return docs
    .map((doc) => {
      const key = String(doc.id);
      const progress = progressMap.get(key) || null;
      const totalPages = progress?.totalPages || 0;
      const currentPage = progress?.currentPage || 0;
      const progressPercent =
        totalPages > 0 && currentPage > 0
          ? Math.min(100, Math.round((currentPage / totalPages) * 100))
          : 0;

      return {
        ...doc,
        title: doc.title || doc.name || "Untitled Document",
        readingProgress: progress,
        progressPercent,
        isBookmarked: docBookmarkSet.has(key),
        pageBookmarkCount: pageBookmarkCounts.get(key) || 0,
      };
    })
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export async function getDocumentById(id) {
  const docId = toDocId(id);
  let doc = await db.documents.get(docId);
  if (!doc && String(id) !== String(docId)) {
    doc = await db.documents.get(String(id));
  }
  if (!doc && typeof docId === "number") {
    doc = await db.documents.get(String(id));
  }
  if (!doc) return null;
  return {
    ...doc,
    title: doc.title || doc.name || "Untitled Document",
  };
}

function normalizeToPdfBlob(raw) {
  if (!raw) return null;
  if (raw instanceof Blob) {
    if (raw.size === 0) return null;
    return raw.type === "application/pdf"
      ? raw
      : new Blob([raw], { type: "application/pdf" });
  }
  if (raw instanceof ArrayBuffer || ArrayBuffer.isView(raw)) {
    const bytes = raw instanceof ArrayBuffer ? raw : new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    if (bytes.byteLength === 0) return null;
    return new Blob([bytes], { type: "application/pdf" });
  }
  return null;
}

export async function getDocumentBlob(id) {
  const docId = toDocId(id);

  let fileRecord = await db.documentFiles.get(docId);
  if (!fileRecord && typeof docId === "number") {
    fileRecord = await db.documentFiles.get(String(id));
  }

  const fromFileRecord = normalizeToPdfBlob(
    fileRecord?.blob ?? fileRecord?.file ?? fileRecord?.pdfData ?? fileRecord?.data
  );
  if (fromFileRecord) {
    return fromFileRecord;
  }

  let doc = await db.documents.get(docId);
  if (!doc && typeof docId === "number") {
    doc = await db.documents.get(String(id));
  }

  return normalizeToPdfBlob(
    doc?.blob ?? doc?.file ?? doc?.pdfData ?? doc?.data
  );
}

export async function getDocumentCoverBlob(id) {
  const docId = toDocId(id);
  let coverRecord = await db.documentCovers.get(docId);
  if (!coverRecord && typeof docId === "number") {
    coverRecord = await db.documentCovers.get(String(id));
  }
  if (coverRecord?.blob instanceof Blob && coverRecord.blob.size > 0) {
    return coverRecord.blob;
  }
  return null;
}

export async function updateDocumentMetadata(
  id,
  {
    title,
    category,
    author,
    description,
    tags,
    coverAction = "keep",
    coverFile = null,
  }
) {
  const docId = toDocId(id);
  const existing = await db.documents.get(docId);
  if (!existing) {
    throw new Error("Document not found.");
  }

  const cleanTitle = (title || "").trim();
  if (!cleanTitle) {
    throw new Error("Document title is required.");
  }

  const normalizedCategory = PDF_CATEGORIES.includes(category)
    ? category
    : existing.category || "Learning";

  const preparedCover =
    coverAction === "replace" && coverFile
      ? await prepareCoverBlob(coverFile)
      : null;

  const now = new Date().toISOString();

  try {
    await db.transaction(
      "rw",
      db.documents,
      db.documentCovers,
      async () => {
        let nextHasCover = Boolean(existing.hasCover);
        let nextCoverUpdatedAt = existing.coverUpdatedAt || null;

        if (coverAction === "remove") {
          await db.documentCovers.delete(docId);
          nextHasCover = false;
          nextCoverUpdatedAt = null;
        } else if (coverAction === "replace" && preparedCover) {
          await db.documentCovers.put({
            documentId: docId,
            blob: preparedCover.blob,
            mimeType: preparedCover.mimeType,
            fileSize: preparedCover.blob.size,
            updatedAt: now,
          });
          nextHasCover = true;
          nextCoverUpdatedAt = now;
        }

        await db.documents.update(docId, {
          title: cleanTitle,
          name: cleanTitle,
          category: normalizedCategory,
          author: (author ?? "").trim(),
          description: (description ?? "").trim(),
          tags: parseTags(tags),
          hasCover: nextHasCover,
          coverUpdatedAt: nextCoverUpdatedAt,
          updatedAt: now,
        });
      }
    );

    return await getDocumentById(docId);
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(
        `Storage quota reached while saving cover image for "${cleanTitle}".`,
        { cause: error }
      );
    }
    throw error;
  }
}

export async function markDocumentOpened(id) {
  const docId = toDocId(id);
  const now = new Date().toISOString();
  const doc = await db.documents.get(docId);
  if (doc) {
    await db.documents.update(docId, { lastOpenedAt: now });
  }
}

export async function deleteDocument(id, { deleteNotes = true } = {}) {
  const docId = toDocId(id);

  await db.transaction(
    "rw",
    db.documents,
    db.documentFiles,
    db.documentCovers,
    db.readingProgress,
    db.bookmarks,
    db.notes,
    async () => {
      await db.documents.delete(docId);
      await db.documentFiles.delete(docId);
      await db.documentCovers.delete(docId);
      await db.readingProgress.delete(docId);
      await db.bookmarks.where("pdfId").equals(docId).delete();

      if (deleteNotes) {
        await db.notes.where("pdfId").equals(docId).delete();
      } else {
        await db.notes
          .where("pdfId")
          .equals(docId)
          .modify({ pdfId: null, pageNumber: null });
      }
    }
  );
}

export async function getCategoryStats() {
  const docs = await db.documents.toArray();
  const stats = {
    total: docs.length,
    Learning: 0,
    Academic: 0,
    Casual: 0,
  };
  for (const doc of docs) {
    if (doc.category && stats[doc.category] !== undefined) {
      stats[doc.category] += 1;
    }
  }
  return stats;
}

export async function searchLibraryDocuments(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return [];
  const docs = await getDocumentsWithLibraryState();
  return docs.filter((doc) => {
    const haystack = [
      doc.title,
      doc.author,
      doc.description,
      doc.category,
      doc.originalFilename,
      ...(Array.isArray(doc.tags) ? doc.tags : []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export async function downloadDocumentPdf(id) {
  const doc = await getDocumentById(id);
  if (!doc) throw new Error("Document not found.");
  const blob = await getDocumentBlob(id);
  if (!blob) throw new Error("PDF file data could not be found in storage.");

  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    const filename =
      doc.originalFilename || `${sanitizeFilename(doc.title)}.pdf`;
    a.download = filename.toLowerCase().endsWith(".pdf")
      ? filename
      : `${filename}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
