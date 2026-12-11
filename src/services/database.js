import Dexie from "dexie";

// Available PDF categories
export const PDF_CATEGORIES = ["Learning", "Academic", "Casual"];

// Create local database for offline application
export const db = new Dexie("OfflineApplication");

// Version 1 (preserved for existing installations)
db.version(1).stores({
  notes: "++id, title, category, createdAt, updatedAt",
  documents: "++id, name, category, fileSize, createdAt",
  learningItems: "++id, title, type, category, createdAt, updatedAt",
  setting: "key",
  records: "++id, category,createdAt",
  readingProgress: "pdfId, updatedAt",
});

// Version 2: full local PDF library, binary blob separation, bookmarks, rich notes & metadata
db.version(2)
  .stores({
    notes: "++id, title, category, pdfId, pageNumber, createdAt, updatedAt",
    documents:
      "++id, title, name, category, author, fileSize, originalFilename, createdAt, updatedAt, lastOpenedAt, *tags",
    documentFiles: "documentId, fileSize, updatedAt",
    learningItems: "++id, title, type, category, createdAt, updatedAt",
    setting: "key",
    records: "++id, category, createdAt",
    readingProgress: "pdfId, updatedAt, lastOpenedAt",
    bookmarks: "++id, pdfId, pageNumber, [pdfId+pageNumber], createdAt",
  })
  .upgrade(async (tx) => {
    const now = new Date().toISOString();

    // Migrate existing documents safely
    const docsTable = tx.table("documents");
    const filesTable = tx.table("documentFiles");
    const existingDocs = await docsTable.toArray();

    for (const doc of existingDocs) {
      const updates = {
        title: doc.title || doc.name || "Untitled Document",
        name: doc.name || doc.title || "Untitled Document",
        category: PDF_CATEGORIES.includes(doc.category)
          ? doc.category
          : "Learning",
        author: doc.author || "",
        description: doc.description || "",
        tags: Array.isArray(doc.tags) ? doc.tags : [],
        originalFilename: doc.originalFilename || doc.file || "",
        createdAt: doc.createdAt || now,
        updatedAt: doc.updatedAt || doc.createdAt || now,
        lastOpenedAt: doc.lastOpenedAt || null,
      };

      // If an older record stored a Blob directly on documents, move it to documentFiles
      if (doc.blob instanceof Blob) {
        await filesTable.put({
          documentId: doc.id,
          blob: doc.blob,
          mimeType: doc.blob.type || "application/pdf",
          fileSize: doc.fileSize || doc.blob.size,
          updatedAt: updates.updatedAt,
        });
        updates.blob = undefined;
      }

      await docsTable.update(doc.id, updates);
    }

    // Ensure existing notes keep compatibility and get default link fields
    const notesTable = tx.table("notes");
    const existingNotes = await notesTable.toArray();
    for (const note of existingNotes) {
      await notesTable.update(note.id, {
        pdfId: note.pdfId ?? null,
        pageNumber: note.pageNumber ?? null,
        content: note.content ?? "",
        category: note.category || "Learning",
        createdAt: note.createdAt || now,
        updatedAt: note.updatedAt || note.createdAt || now,
      });
    }

    // Ensure readingProgress records have lastOpenedAt
    const progressTable = tx.table("readingProgress");
    const existingProgress = await progressTable.toArray();
    for (const prog of existingProgress) {
      await progressTable.update(prog.pdfId, {
        lastOpenedAt: prog.lastOpenedAt || prog.updatedAt || now,
      });
    }
  });

// Version 3: add dedicated local storage table for optional custom PDF cover images
db.version(3)
  .stores({
    notes: "++id, title, category, pdfId, pageNumber, createdAt, updatedAt",
    documents:
      "++id, title, name, category, author, fileSize, originalFilename, createdAt, updatedAt, lastOpenedAt, *tags",
    documentFiles: "documentId, fileSize, updatedAt",
    documentCovers: "documentId, mimeType, fileSize, updatedAt",
    learningItems: "++id, title, type, category, createdAt, updatedAt",
    setting: "key",
    records: "++id, category, createdAt",
    readingProgress: "pdfId, updatedAt, lastOpenedAt",
    bookmarks: "++id, pdfId, pageNumber, [pdfId+pageNumber], createdAt",
  })
  .upgrade(async (tx) => {
    const docsTable = tx.table("documents");
    const existingDocs = await docsTable.toArray();
    for (const doc of existingDocs) {
      await docsTable.update(doc.id, {
        hasCover: Boolean(doc.hasCover),
        coverUpdatedAt: doc.coverUpdatedAt || null,
      });
    }
  });

export async function getStorageEstimate() {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
    return { supported: false, usage: 0, quota: 0 };
  }
  try {
    const estimate = await navigator.storage.estimate();
    return {
      supported: true,
      usage: estimate.usage || 0,
      quota: estimate.quota || 0,
    };
  } catch {
    return { supported: false, usage: 0, quota: 0 };
  }
}

export async function requestPersistentStorage() {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) {
    return false;
  }
  try {
    const already = await navigator.storage.persisted();
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function isQuotaExceededError(error) {
  if (!error) return false;
  const name = error.name || error.inner?.name || "";
  const message = String(error.message || "").toLowerCase();
  return (
    name === "QuotaExceededError" ||
    name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    message.includes("quota") ||
    message.includes("disk space")
  );
}
