import { useMemo, useState } from "react";
import {
  LayoutGrid,
  List,
  Search,
  Plus,
  Library,
  ArrowUpDown,
  LoaderCircle,
} from "lucide-react";
import { PDF_CATEGORIES } from "../services/database.js";
import {
  downloadDocumentPdf,
  getDocumentsWithLibraryState,
} from "../services/documentService.js";
import { toggleDocumentBookmark } from "../services/bookmarkService.js";
import { useLiveQuery } from "../hooks/useLiveQuery.js";
import { useApp } from "../context/appContextValue.js";
import DocumentCard from "../components/documents/DocumentCard.jsx";
import EditDocumentModal from "../components/documents/EditDocumentModal.jsx";
import DeleteDocumentDialog from "../components/documents/DeleteDocumentDialog.jsx";
import EmptyState from "../components/common/EmptyState.jsx";

export default function DocumentsPage({
  fixedCategory = null,
  title = "All Documents",
  subtitle = "Browse, organize, and open every PDF stored locally on your device.",
  defaultSort = "newest",
}) {
  const { openUploadModal, showToast } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState(defaultSort);
  const [viewMode, setViewMode] = useState("grid");
  const [editingDoc, setEditingDoc] = useState(null);
  const [deletingDoc, setDeletingDoc] = useState(null);

  const { data: documents, loading } = useLiveQuery(
    () => getDocumentsWithLibraryState(),
    [],
    []
  );

  const activeCategory = fixedCategory || selectedCategory;

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = documents.filter((doc) => {
      if (activeCategory !== "All" && doc.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        doc.title,
        doc.author,
        doc.description,
        doc.category,
        ...(Array.isArray(doc.tags) ? doc.tags : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...filtered];
    switch (sortBy) {
      case "oldest":
        sorted.sort(
          (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
        );
        break;
      case "alpha":
        sorted.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
        break;
      case "size":
        sorted.sort((a, b) => (b.fileSize || 0) - (a.fileSize || 0));
        break;
      case "newest":
      default:
        sorted.sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
        break;
    }
    return sorted;
  }, [documents, activeCategory, searchQuery, sortBy]);

  async function handleToggleBookmark(doc) {
    try {
      const added = await toggleDocumentBookmark(doc.id);
      showToast({
        type: "success",
        title: added ? "Bookmarked document" : "Bookmark removed",
        description: doc.title,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Bookmark failed",
        description: err?.message || "Could not update bookmark.",
      });
    }
  }

  async function handleExportPdf(doc) {
    try {
      await downloadDocumentPdf(doc.id);
      showToast({
        type: "success",
        title: "Exported PDF",
        description: doc.title,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Export failed",
        description: err?.message || "Could not export PDF.",
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-default)] pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-serif text-3xl font-medium tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            <span className="text-sm font-medium tabular-nums text-[var(--text-muted)]">
              ({filteredDocs.length})
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openUploadModal(fixedCategory || "Learning")}
          className="btn-primary shrink-0"
        >
          <Plus size={16} />
          Add PDF
        </button>
      </div>

      {/* Filter & View Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by title, author, or tag..."
              className="input-field h-9 pl-9 text-xs sm:text-sm"
            />
          </div>

          {!fixedCategory && (
            <div
              role="tablist"
              aria-label="Filter by category"
              className="inline-flex w-fit rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5"
            >
              {["All", ...PDF_CATEGORIES].map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <div className="flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5">
            <ArrowUpDown size={13} className="text-[var(--text-muted)]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort documents"
              className="bg-transparent text-xs font-medium text-[var(--text-primary)]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="alpha">Title (A–Z)</option>
              <option value="size">File size</option>
            </select>
          </div>

          <div className="inline-flex h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center justify-center rounded-md px-2.5 transition-colors ${
                viewMode === "grid"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
              aria-label="Grid view"
              title="Grid view"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center justify-center rounded-md px-2.5 transition-colors ${
                viewMode === "list"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
              aria-label="List view"
              title="List view"
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Document Collection */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-secondary)]">
          <LoaderCircle size={20} className="mr-2.5 animate-spin" />
          <span className="text-sm">Loading library...</span>
        </div>
      ) : filteredDocs.length > 0 ? (
        viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                viewMode="grid"
                onToggleBookmark={handleToggleBookmark}
                onEdit={setEditingDoc}
                onDelete={setDeletingDoc}
                onExportPdf={handleExportPdf}
              />
            ))}
          </div>
        ) : (
          <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
            {filteredDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                viewMode="list"
                onToggleBookmark={handleToggleBookmark}
                onEdit={setEditingDoc}
                onDelete={setDeletingDoc}
                onExportPdf={handleExportPdf}
              />
            ))}
          </div>
        )
      ) : (
        <EmptyState
          icon={Library}
          title={
            searchQuery || (!fixedCategory && selectedCategory !== "All")
              ? "No matching documents"
              : fixedCategory
              ? `No ${fixedCategory} documents yet`
              : "No PDFs in your library"
          }
          description={
            searchQuery || (!fixedCategory && selectedCategory !== "All")
              ? "Try adjusting your search query or category filter."
              : "Upload PDFs from your device to read and annotate offline."
          }
          action={
            <button
              type="button"
              onClick={() => openUploadModal(fixedCategory || "Learning")}
              className="btn-primary"
            >
              <Plus size={15} />
              Add PDF
            </button>
          }
        />
      )}

      <EditDocumentModal
        document={editingDoc}
        onClose={() => setEditingDoc(null)}
      />
      <DeleteDocumentDialog
        document={deletingDoc}
        onClose={() => setDeletingDoc(null)}
      />
    </div>
  );
}
