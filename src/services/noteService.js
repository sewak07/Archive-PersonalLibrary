import { db } from "./database.js";

function normalizePdfId(pdfId) {
  if (pdfId === null || pdfId === undefined || pdfId === "") return null;
  const num = Number(pdfId);
  return Number.isNaN(num) ? pdfId : num;
}

export async function getAllNotes() {
  const [notes, docs] = await Promise.all([
    db.notes.toArray(),
    db.documents.toArray(),
  ]);
  const docMap = new Map(docs.map((d) => [String(d.id), d]));

  return notes
    .map((note) => {
      const linkedDoc =
        note.pdfId !== null && note.pdfId !== undefined
          ? docMap.get(String(note.pdfId)) || null
          : null;
      return {
        ...note,
        documentTitle: linkedDoc
          ? linkedDoc.title || linkedDoc.name || "Untitled Document"
          : null,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt || 0) -
        new Date(a.updatedAt || a.createdAt || 0)
    );
}

export async function getNotesForDocument(pdfId) {
  const docId = normalizePdfId(pdfId);
  if (docId === null) return [];
  const notes = await db.notes.where("pdfId").equals(docId).toArray();
  return notes.sort(
    (a, b) =>
      new Date(b.updatedAt || b.createdAt || 0) -
      new Date(a.updatedAt || a.createdAt || 0)
  );
}

export async function createNote({
  title = "",
  content = "",
  category = "Learning",
  pdfId = null,
  pageNumber = null,
}) {
  const now = new Date().toISOString();
  const parsedPage =
    pageNumber !== null && pageNumber !== undefined && pageNumber !== ""
      ? Math.max(1, Number(pageNumber))
      : null;

  const id = await db.notes.add({
    title: title.trim() || "Untitled Note",
    content: content || "",
    category: category || "Learning",
    pdfId: normalizePdfId(pdfId),
    pageNumber: Number.isFinite(parsedPage) ? parsedPage : null,
    createdAt: now,
    updatedAt: now,
  });

  return await db.notes.get(id);
}

export async function updateNote(id, updates) {
  const noteId = Number(id);
  const existing = await db.notes.get(noteId);
  if (!existing) {
    throw new Error("Note not found.");
  }

  const now = new Date().toISOString();
  const parsedPage =
    updates.pageNumber !== undefined
      ? updates.pageNumber !== null && updates.pageNumber !== ""
        ? Math.max(1, Number(updates.pageNumber))
        : null
      : existing.pageNumber;

  const next = {
    title:
      updates.title !== undefined
        ? updates.title.trim() || "Untitled Note"
        : existing.title,
    content: updates.content !== undefined ? updates.content : existing.content,
    category:
      updates.category !== undefined ? updates.category : existing.category,
    pdfId:
      updates.pdfId !== undefined
        ? normalizePdfId(updates.pdfId)
        : existing.pdfId,
    pageNumber: Number.isFinite(parsedPage) ? parsedPage : null,
    updatedAt: now,
  };

  await db.notes.update(noteId, next);
  return await db.notes.get(noteId);
}

export async function deleteNote(id) {
  await db.notes.delete(Number(id));
}

export async function searchNotes(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return [];
  const notes = await getAllNotes();
  return notes.filter((note) => {
    const haystack = [
      note.title,
      note.content,
      note.category,
      note.documentTitle,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
