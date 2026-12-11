import { db } from "./database.js";

function toDocId(id) {
  const num = Number(id);
  return Number.isNaN(num) ? id : num;
}

export async function getReadingProgress(pdfId) {
  const docId = toDocId(pdfId);
  return (await db.readingProgress.get(docId)) || null;
}

export async function saveReadingProgress(
  pdfId,
  { currentPage, totalPages, touchOpened = false }
) {
  const docId = toDocId(pdfId);
  const now = new Date().toISOString();
  const existing = await db.readingProgress.get(docId);

  const record = {
    pdfId: docId,
    currentPage: Math.max(1, Number(currentPage) || 1),
    totalPages: Math.max(0, Number(totalPages) || existing?.totalPages || 0),
    lastOpenedAt: touchOpened
      ? now
      : existing?.lastOpenedAt || existing?.updatedAt || now,
    updatedAt: now,
  };

  await db.transaction("rw", db.readingProgress, db.documents, async () => {
    await db.readingProgress.put(record);
    if (touchOpened) {
      const doc = await db.documents.get(docId);
      if (doc) {
        await db.documents.update(docId, { lastOpenedAt: now });
      }
    }
  });

  return record;
}

export async function getRecentlyOpenedDocuments(limit = null) {
  const [docs, progressList] = await Promise.all([
    db.documents.toArray(),
    db.readingProgress.toArray(),
  ]);

  const progressMap = new Map(
    progressList.map((p) => [String(p.pdfId), p])
  );

  const combined = docs
    .map((doc) => {
      const prog = progressMap.get(String(doc.id));
      const lastOpenedAt =
        prog?.lastOpenedAt || doc.lastOpenedAt || prog?.updatedAt || null;
      if (!lastOpenedAt) return null;

      const currentPage = prog?.currentPage || 1;
      const totalPages = prog?.totalPages || 0;
      const progressPercent =
        totalPages > 0
          ? Math.min(100, Math.round((currentPage / totalPages) * 100))
          : 0;

      return {
        ...doc,
        title: doc.title || doc.name || "Untitled Document",
        currentPage,
        totalPages,
        progressPercent,
        lastOpenedAt,
        updatedAt: prog?.updatedAt || lastOpenedAt,
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.lastOpenedAt) - new Date(a.lastOpenedAt));

  return limit ? combined.slice(0, limit) : combined;
}
