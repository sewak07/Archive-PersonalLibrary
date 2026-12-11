import { useMemo, useState } from "react";
import { motion } from "motion/react";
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
  subtitle = "Browse, organize, and open every PDF stored in your local reading room.",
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
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-3xl font-medium tracking-tight text-[#26241f] sm:text-4xl dark:text-[#efeae2]">
              {title}
            </h1>
            <span className="rounded-full border border-[#eae6dd] bg-white px-3 py-0.5 text-xs font-semibold text-[#68645c] dark:border-[#312e29] dark:bg-[#201e1b] dark:text-[#b5afa4]">
              {filteredDocs.length}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[#68645c] dark:text-[#b5afa4]">
            {subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openUploadModal(fixedCategory || "Learning")}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#8d4d2f] dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
        >
          <Plus size={16} />
          Add PDF
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#eae6dd] bg-white p-4 dark:border-[#312e29] dark:bg-[#201e1b]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#938e84]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by title, author, or tag..."
              className="w-full rounded-xl border border-[#e3ddd2] bg-[#faf8f4] py-2 pr-3 pl-9 text-sm text-[#26241f] placeholder-[#938e84] outline-none transition focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2] dark:focus:border-[#c8764f]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Sort */}
            <div className="flex items-center gap-2 rounded-xl border border-[#e3ddd2] bg-[#faf8f4] px-3 py-1.5 dark:border-[#34302a] dark:bg-[#191715]">
              <ArrowUpDown size={14} className="text-[#938e84]" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort documents"
                className="bg-transparent text-xs font-medium text-[#26241f] outline-none dark:text-[#efeae2]"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="alpha">Alphabetical (A–Z)</option>
                <option value="size">File size (largest)</option>
              </select>
            </div>

            {/* Grid / List View */}
            <div className="flex rounded-xl border border-[#e3ddd2] bg-[#faf8f4] p-1 dark:border-[#34302a] dark:bg-[#191715]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "grid"
                    ? "bg-white text-[#a65e3b] shadow-xs dark:bg-[#2a2621] dark:text-[#c8764f]"
                    : "text-[#938e84] hover:text-[#26241f] dark:hover:text-[#efeae2]"
                }`}
                aria-label="Grid view"
                title="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "list"
                    ? "bg-white text-[#a65e3b] shadow-xs dark:bg-[#2a2621] dark:text-[#c8764f]"
                    : "text-[#938e84] hover:text-[#26241f] dark:hover:text-[#efeae2]"
                }`}
                aria-label="List view"
                title="List view"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Category filter chips */}
        {!fixedCategory && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#f0ece3] pt-3 dark:border-[#2c2924]">
            {["All", ...PDF_CATEGORIES].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-[#a65e3b] text-white dark:bg-[#c8764f]"
                      : "bg-[#f5f2eb] text-[#68645c] hover:bg-[#ebe5da] dark:bg-[#292622] dark:text-[#b5afa4] dark:hover:bg-[#322e29]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Document Grid / List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#68645c]">
          <LoaderCircle size={22} className="mr-3 animate-spin" />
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
          <div className="space-y-3">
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
              ? "No matching PDFs"
              : fixedCategory
              ? `No ${fixedCategory} documents yet`
              : "Your library is empty"
          }
          description={
            searchQuery || (!fixedCategory && selectedCategory !== "All")
              ? "Try adjusting your search query or category filter."
              : "Add PDF files directly from your device to store them locally for offline reading."
          }
          action={
            <button
              type="button"
              onClick={() => openUploadModal(fixedCategory || "Learning")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8d4d2f] dark:bg-[#c8764f]"
            >
              <Plus size={16} />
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
    </motion.div>
  );
}
