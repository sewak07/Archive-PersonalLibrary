import JSZip from "jszip";
import { db, isQuotaExceededError } from "./database.js";
import { sanitizeFilename } from "../utils/formatters.js";

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
}

function dateStamp() {
  return new Date().toISOString().slice(0, 10);
}

export async function exportMetadataJson() {
  const [documents, notes, bookmarks, readingProgress, settings] =
    await Promise.all([
      db.documents.toArray(),
      db.notes.toArray(),
      db.bookmarks.toArray(),
      db.readingProgress.toArray(),
      db.setting.toArray(),
    ]);

  const payload = {
    app: "Archive",
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    documents: documents.map((doc) => {
      const rest = { ...doc };
      delete rest.blob;
      return rest;
    }),
    notes,
    bookmarks,
    readingProgress,
    settings,
  };

  const jsonBlob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  triggerDownload(jsonBlob, `archive-metadata-${dateStamp()}.json`);
}

export async function exportFullBackupZip(onProgress) {
  const [
    documents,
    documentFiles,
    documentCovers,
    notes,
    bookmarks,
    readingProgress,
    settings,
  ] = await Promise.all([
    db.documents.toArray(),
    db.documentFiles.toArray(),
    db.documentCovers.toArray(),
    db.notes.toArray(),
    db.bookmarks.toArray(),
    db.readingProgress.toArray(),
    db.setting.toArray(),
  ]);

  const fileMap = new Map(
    documentFiles.map((f) => [String(f.documentId), f])
  );
  const coverMap = new Map(
    documentCovers.map((c) => [String(c.documentId), c])
  );

  const zip = new JSZip();
  const exportedDocs = [];
  const total = documents.length;

  for (let i = 0; i < total; i++) {
    const doc = documents[i];
    const cleanDoc = { ...doc };
    delete cleanDoc.blob;

    const fileEntry = fileMap.get(String(doc.id));
    const blob = fileEntry?.blob || (doc.blob instanceof Blob ? doc.blob : null);

    let backupFilePath = null;
    if (blob instanceof Blob) {
      const baseName = sanitizeFilename(
        doc.originalFilename || `${doc.title || doc.name || "document"}.pdf`
      );
      const safeName = baseName.toLowerCase().endsWith(".pdf")
        ? baseName
        : `${baseName}.pdf`;
      backupFilePath = `pdfs/${doc.id}_${safeName}`;
      zip.file(backupFilePath, blob, { compression: "STORE" });
    }

    const coverEntry = coverMap.get(String(doc.id));
    let backupCoverPath = null;
    let backupCoverMime = null;
    if (coverEntry?.blob instanceof Blob) {
      const mime = (coverEntry.mimeType || coverEntry.blob.type || "image/jpeg").toLowerCase();
      const ext = mime.includes("png")
        ? "png"
        : mime.includes("webp")
        ? "webp"
        : "jpg";
      backupCoverPath = `covers/${doc.id}_cover.${ext}`;
      backupCoverMime = mime;
      zip.file(backupCoverPath, coverEntry.blob, { compression: "STORE" });
    }

    exportedDocs.push({
      ...cleanDoc,
      backupFilePath,
      backupCoverPath,
      backupCoverMime,
    });

    onProgress?.({
      stage: "packing",
      percentage: Math.round(((i + 1) / Math.max(total, 1)) * 60),
    });
  }

  const manifest = {
    app: "Archive",
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    documents: exportedDocs,
    notes,
    bookmarks,
    readingProgress,
    settings,
  };

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));

  const zipBlob = await zip.generateAsync(
    {
      type: "blob",
      compression: "STORE",
    },
    (meta) => {
      onProgress?.({
        stage: "generating",
        percentage: 60 + Math.round((meta.percent || 0) * 0.4),
      });
    }
  );

  triggerDownload(zipBlob, `archive-backup-${dateStamp()}.zip`);

  return {
    documentsCount: exportedDocs.length,
    notesCount: notes.length,
    bookmarksCount: bookmarks.length,
  };
}

export async function importFullBackupZip(
  zipFile,
  { mode = "merge" } = {},
  onProgress
) {
  if (!zipFile) {
    throw new Error("Please select a backup .zip file.");
  }

  let zip;
  try {
    zip = await JSZip.loadAsync(zipFile);
  } catch {
    throw new Error("The selected file is not a valid ZIP archive.");
  }

  const manifestEntry = zip.file("manifest.json");
  if (!manifestEntry) {
    throw new Error(
      "This ZIP archive does not contain an Archive manifest.json file."
    );
  }

  let manifest;
  try {
    const manifestText = await manifestEntry.async("text");
    manifest = JSON.parse(manifestText);
  } catch {
    throw new Error("Backup manifest.json is corrupted or unreadable.");
  }

  if (!manifest || !Array.isArray(manifest.documents)) {
    throw new Error("Invalid backup format: missing documents list.");
  }

  // Pre-extract PDF blobs from ZIP before opening IndexedDB transaction
  const extractedDocs = [];
  const totalDocs = manifest.documents.length;

  for (let i = 0; i < totalDocs; i++) {
    const doc = manifest.documents[i];
    let blob = null;
    if (doc.backupFilePath) {
      const entry = zip.file(doc.backupFilePath);
      if (entry) {
        const buffer = await entry.async("arraybuffer");
        blob = new Blob([buffer], { type: "application/pdf" });
      }
    }
    let coverBlob = null;
    let coverMime = doc.backupCoverMime || "image/jpeg";
    if (doc.backupCoverPath) {
      const coverEntry = zip.file(doc.backupCoverPath);
      if (coverEntry) {
        const coverBuffer = await coverEntry.async("arraybuffer");
        coverBlob = new Blob([coverBuffer], { type: coverMime });
      }
    }
    extractedDocs.push({ doc, blob, coverBlob, coverMime });
    onProgress?.({
      stage: "extracting",
      percentage: Math.round(((i + 1) / Math.max(totalDocs, 1)) * 60),
    });
  }

  try {
    const summary = await db.transaction(
      "rw",
      db.documents,
      db.documentFiles,
      db.documentCovers,
      db.notes,
      db.bookmarks,
      db.readingProgress,
      db.setting,
      async () => {
        if (mode === "replace") {
          await Promise.all([
            db.documents.clear(),
            db.documentFiles.clear(),
            db.documentCovers.clear(),
            db.notes.clear(),
            db.bookmarks.clear(),
            db.readingProgress.clear(),
            db.setting.clear(),
          ]);
        }

        const idMap = new Map();
        let restoredDocs = 0;

        for (const { doc, blob, coverBlob, coverMime } of extractedDocs) {
          const oldId = doc.id;
          const docPayload = { ...doc };
          delete docPayload.id;
          delete docPayload.backupFilePath;
          delete docPayload.backupCoverPath;
          delete docPayload.backupCoverMime;
          delete docPayload.blob;

          const now = new Date().toISOString();
          const newId = await db.documents.add({
            title: docPayload.title || docPayload.name || "Untitled Document",
            name: docPayload.name || docPayload.title || "Untitled Document",
            category: docPayload.category || "Learning",
            author: docPayload.author || "",
            description: docPayload.description || "",
            tags: Array.isArray(docPayload.tags) ? docPayload.tags : [],
            fileSize: blob ? blob.size : docPayload.fileSize || 0,
            originalFilename: docPayload.originalFilename || "",
            hasCover: Boolean(coverBlob),
            coverUpdatedAt: coverBlob ? docPayload.coverUpdatedAt || now : null,
            createdAt: docPayload.createdAt || now,
            updatedAt: docPayload.updatedAt || now,
            lastOpenedAt: docPayload.lastOpenedAt || null,
          });

          if (blob) {
            await db.documentFiles.put({
              documentId: newId,
              blob,
              mimeType: "application/pdf",
              fileSize: blob.size,
              updatedAt: now,
            });
          }

          if (coverBlob) {
            await db.documentCovers.put({
              documentId: newId,
              blob: coverBlob,
              mimeType: coverMime,
              fileSize: coverBlob.size,
              updatedAt: now,
            });
          }

          if (oldId !== undefined && oldId !== null) {
            idMap.set(String(oldId), newId);
          }
          restoredDocs += 1;
        }

        // Restore reading progress mapped to new document IDs
        let restoredProgress = 0;
        if (Array.isArray(manifest.readingProgress)) {
          for (const prog of manifest.readingProgress) {
            const mappedPdfId = idMap.get(String(prog.pdfId));
            if (mappedPdfId !== undefined) {
              await db.readingProgress.put({
                ...prog,
                pdfId: mappedPdfId,
              });
              restoredProgress += 1;
            }
          }
        }

        // Restore bookmarks mapped to new document IDs
        let restoredBookmarks = 0;
        if (Array.isArray(manifest.bookmarks)) {
          for (const bm of manifest.bookmarks) {
            const mappedPdfId = idMap.get(String(bm.pdfId));
            if (mappedPdfId !== undefined) {
              const payload = { ...bm };
              delete payload.id;
              await db.bookmarks.add({
                ...payload,
                pdfId: mappedPdfId,
              });
              restoredBookmarks += 1;
            }
          }
        }

        // Restore notes
        let restoredNotes = 0;
        if (Array.isArray(manifest.notes)) {
          for (const note of manifest.notes) {
            const payload = { ...note };
            delete payload.id;
            const mappedPdfId =
              note.pdfId !== null && note.pdfId !== undefined
                ? idMap.get(String(note.pdfId)) ?? null
                : null;
            await db.notes.add({
              ...payload,
              pdfId: mappedPdfId,
              pageNumber: mappedPdfId ? note.pageNumber ?? null : null,
            });
            restoredNotes += 1;
          }
        }

        // Restore settings
        if (Array.isArray(manifest.settings)) {
          for (const row of manifest.settings) {
            if (row?.key) {
              await db.setting.put(row);
            }
          }
        }

        return {
          restoredDocs,
          restoredNotes,
          restoredBookmarks,
          restoredProgress,
        };
      }
    );

    onProgress?.({ stage: "done", percentage: 100 });
    return summary;
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new Error(
        "Storage quota exceeded while restoring backup. Try clearing old files or using Replace mode.",
        { cause: error }
      );
    }
    throw error;
  }
}

export async function clearAllApplicationData() {
  await db.transaction(
    "rw",
    db.documents,
    db.documentFiles,
    db.documentCovers,
    db.notes,
    db.bookmarks,
    db.readingProgress,
    db.setting,
    db.learningItems,
    db.records,
    async () => {
      await Promise.all([
        db.documents.clear(),
        db.documentFiles.clear(),
        db.documentCovers.clear(),
        db.notes.clear(),
        db.bookmarks.clear(),
        db.readingProgress.clear(),
        db.setting.clear(),
        db.learningItems.clear(),
        db.records.clear(),
      ]);
    }
  );
}
