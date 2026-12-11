import { db } from "./database.js";

function toDocId(id) {
  const num = Number(id);
  return Number.isNaN(num) ? id : num;
}

export async function isDocumentBookmarked(pdfId) {
  const docId = toDocId(pdfId);
  const found = await db.bookmarks
    .where("[pdfId+pageNumber]")
    .equals([docId, 0])
    .first();
  return Boolean(found);
}

export async function isPageBookmarked(pdfId, pageNumber) {
  const docId = toDocId(pdfId);
  const page = Number(pageNumber) || 1;
  const found = await db.bookmarks
    .where("[pdfId+pageNumber]")
    .equals([docId, page])
    .first();
  return Boolean(found);
}

export async function toggleDocumentBookmark(pdfId) {
  const docId = toDocId(pdfId);
  const existing = await db.bookmarks
    .where("[pdfId+pageNumber]")
    .equals([docId, 0])
    .first();

  if (existing) {
    await db.bookmarks.delete(existing.id);
    return false;
  }

  await db.bookmarks.add({
    pdfId: docId,
    pageNumber: 0,
    label: "Document bookmark",
    createdAt: new Date().toISOString(),
  });
  return true;
}

export async function togglePageBookmark(pdfId, pageNumber, label = "") {
  const docId = toDocId(pdfId);
  const page = Math.max(1, Number(pageNumber) || 1);
  const existing = await db.bookmarks
    .where("[pdfId+pageNumber]")
    .equals([docId, page])
    .first();

  if (existing) {
    await db.bookmarks.delete(existing.id);
    return false;
  }

  await db.bookmarks.add({
    pdfId: docId,
    pageNumber: page,
    label: label.trim() || `Page ${page}`,
    createdAt: new Date().toISOString(),
  });
  return true;
}

export async function getBookmarksForDocument(pdfId) {
  const docId = toDocId(pdfId);
  const list = await db.bookmarks.where("pdfId").equals(docId).toArray();
  return list.sort((a, b) => (a.pageNumber || 0) - (b.pageNumber || 0));
}

export async function getAllBookmarksWithDocuments() {
  const [bookmarks, docs] = await Promise.all([
    db.bookmarks.toArray(),
    db.documents.toArray(),
  ]);

  const docMap = new Map(docs.map((d) => [String(d.id), d]));

  return bookmarks
    .map((bookmark) => {
      const doc = docMap.get(String(bookmark.pdfId));
      if (!doc) return null;
      return {
        ...bookmark,
        document: {
          ...doc,
          title: doc.title || doc.name || "Untitled Document",
        },
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function removeBookmark(bookmarkId) {
  await db.bookmarks.delete(bookmarkId);
}
