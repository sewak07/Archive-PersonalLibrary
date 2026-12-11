import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Sun,
  Moon,
  Monitor,
  HardDrive,
  Download,
  Upload,
  Trash2,
  FileJson,
  Archive,
  Info,
  LoaderCircle,
} from "lucide-react";
import { db, getStorageEstimate } from "../services/database.js";
import {
  downloadDocumentPdf,
  getAllDocuments,
} from "../services/documentService.js";
import {
  clearAllApplicationData,
  exportFullBackupZip,
  exportMetadataJson,
  importFullBackupZip,
} from "../services/backupService.js";
import { useLiveQuery } from "../hooks/useLiveQuery.js";
import { useApp } from "../context/appContextValue.js";
import { formatFileSize } from "../utils/formatters.js";
import ConfirmDialog from "../components/common/ConfirmDialog.jsx";

export default function SettingsPage() {
  const { settings, updateSettings, showToast } = useApp();
  const importInputRef = useRef(null);

  const [storage, setStorage] = useState({
    supported: false,
    usage: 0,
    quota: 0,
  });
  const [selectedExportDocId, setSelectedExportDocId] = useState("");
  const [importMode, setImportMode] = useState("merge"); // "merge" | "replace"
  const [busyAction, setBusyAction] = useState(null); // "zip-export" | "zip-import" | "clear" | null
  const [progressPercent, setProgressPercent] = useState(0);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const { data: counts } = useLiveQuery(
    async () => {
      const [docsCount, notesCount, bookmarksCount, docs] = await Promise.all([
        db.documents.count(),
        db.notes.count(),
        db.bookmarks.count(),
        getAllDocuments(),
      ]);
      return { docsCount, notesCount, bookmarksCount, docs };
    },
    [],
    { docsCount: 0, notesCount: 0, bookmarksCount: 0, docs: [] }
  );

  useEffect(() => {
    getStorageEstimate().then(setStorage);
  }, [counts.docsCount, counts.notesCount]);

  const effectiveExportDocId =
    counts.docs.some((d) => String(d.id) === selectedExportDocId)
      ? selectedExportDocId
      : counts.docs[0]
      ? String(counts.docs[0].id)
      : "";

  async function handleExportMetadata() {
    try {
      await exportMetadataJson();
      showToast({
        type: "success",
        title: "Metadata exported",
        description: "Downloaded JSON library catalog.",
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Export failed",
        description: err?.message || "",
      });
    }
  }

  async function handleExportSinglePdf() {
    if (!effectiveExportDocId) return;
    try {
      await downloadDocumentPdf(effectiveExportDocId);
      showToast({ type: "success", title: "PDF downloaded" });
    } catch (err) {
      showToast({
        type: "error",
        title: "Download failed",
        description: err?.message || "",
      });
    }
  }

  async function handleExportFullZip() {
    setBusyAction("zip-export");
    setProgressPercent(0);
    try {
      const summary = await exportFullBackupZip((p) =>
        setProgressPercent(p.percentage || 0)
      );
      showToast({
        type: "success",
        title: "Full backup exported",
        description: `Backed up ${summary.documentsCount} PDFs and ${summary.notesCount} notes.`,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "Backup failed",
        description: err?.message || "Could not create backup ZIP.",
      });
    } finally {
      setBusyAction(null);
      setProgressPercent(0);
    }
  }

  async function handleImportZipFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusyAction("zip-import");
    setProgressPercent(0);
    try {
      const summary = await importFullBackupZip(
        file,
        { mode: importMode },
        (p) => setProgressPercent(p.percentage || 0)
      );
      showToast({
        type: "success",
        title: "Backup restored",
        description: `Restored ${summary.restoredDocs} PDFs, ${summary.restoredNotes} notes, and ${summary.restoredBookmarks} bookmarks.`,
      });
      getStorageEstimate().then(setStorage);
    } catch (err) {
      showToast({
        type: "error",
        title: "Restore failed",
        description: err?.message || "Could not import backup archive.",
      });
    } finally {
      setBusyAction(null);
      setProgressPercent(0);
    }
  }

  async function handleClearAll() {
    setBusyAction("clear");
    try {
      await clearAllApplicationData();
      setConfirmClearOpen(false);
      showToast({
        type: "success",
        title: "All local data cleared",
        description: "IndexedDB tables have been reset.",
      });
      getStorageEstimate().then(setStorage);
    } catch (err) {
      showToast({
        type: "error",
        title: "Reset failed",
        description: err?.message || "",
      });
    } finally {
      setBusyAction(null);
    }
  }

  const remainingStorage =
    storage.supported && storage.quota > 0
      ? Math.max(0, storage.quota - storage.usage)
      : 0;
  const usagePercent =
    storage.supported && storage.quota > 0
      ? Math.min(100, Math.round((storage.usage / storage.quota) * 100))
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mx-auto max-w-4xl space-y-6"
    >
      <div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-[#26241f] sm:text-4xl dark:text-[#efeae2]">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-[#68645c] dark:text-[#b5afa4]">
          Customize appearance, reading defaults, local storage, and complete offline backups.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-2xl border border-[#eae6dd] bg-white p-5 sm:p-6 dark:border-[#312e29] dark:bg-[#201e1b]">
        <h2 className="font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
          Appearance
        </h2>
        <p className="mt-1 text-xs text-[#68645c] dark:text-[#b5afa4]">
          Choose how Archive looks across your reading sessions.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
            { id: "system", label: "System", icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = settings.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateSettings({ theme: opt.id })}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "border-[#a65e3b] bg-[#f7efe9] text-[#a65e3b] dark:border-[#c8764f] dark:bg-[#2b211b] dark:text-[#c8764f]"
                    : "border-[#eae6dd] bg-[#faf8f4] text-[#68645c] hover:border-[#d5cebf] dark:border-[#312e29] dark:bg-[#191715] dark:text-[#b5afa4]"
                }`}
              >
                <Icon size={17} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Reading Preferences */}
      <section className="rounded-2xl border border-[#eae6dd] bg-white p-5 sm:p-6 dark:border-[#312e29] dark:bg-[#201e1b]">
        <h2 className="font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
          Reading Preferences
        </h2>
        <p className="mt-1 text-xs text-[#68645c] dark:text-[#b5afa4]">
          Configure how documents open in the built-in PDF reader.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#68645c] dark:text-[#b5afa4]">
              Default Zoom
            </label>
            <select
              value={String(settings.defaultZoom)}
              onChange={(e) => {
                const val = e.target.value;
                updateSettings({
                  defaultZoom: val === "fit-width" ? "fit-width" : Number(val),
                });
              }}
              className="w-full rounded-xl border border-[#e3ddd2] bg-[#faf8f4] px-3.5 py-2.5 text-sm text-[#26241f] outline-none focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            >
              <option value="fit-width">Fit Width (Recommended)</option>
              <option value="0.75">75%</option>
              <option value="1">100%</option>
              <option value="1.25">125%</option>
              <option value="1.5">150%</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <div className="rounded-xl border border-[#eae6dd] bg-[#faf8f4] px-3.5 py-2.5 text-xs text-[#68645c] dark:border-[#312e29] dark:bg-[#191715] dark:text-[#b5afa4]">
              <span className="font-medium text-[#26241f] dark:text-[#efeae2]">
                Scrolling Mode:
              </span>{" "}
              Continuous vertical scroll with automatic page tracking
            </div>
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-[#eae6dd] bg-[#faf8f4] px-4 py-3 dark:border-[#312e29] dark:bg-[#191715]">
          <div>
            <p className="text-sm font-medium text-[#26241f] dark:text-[#efeae2]">
              Remember last read page
            </p>
            <p className="text-xs text-[#68645c] dark:text-[#b5afa4]">
              Automatically restore your previous page when reopening a PDF.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.rememberLastPage !== false}
            onChange={(e) =>
              updateSettings({ rememberLastPage: e.target.checked })
            }
            className="h-4 w-4 accent-[#a65e3b]"
          />
        </label>
      </section>

      {/* Storage Overview */}
      <section className="rounded-2xl border border-[#eae6dd] bg-white p-5 sm:p-6 dark:border-[#312e29] dark:bg-[#201e1b]">
        <div className="flex items-center gap-2">
          <HardDrive
            size={18}
            className="text-[#a65e3b] dark:text-[#c8764f]"
          />
          <h2 className="font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
            Local Storage (IndexedDB)
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-3.5 dark:border-[#312e29] dark:bg-[#191715]">
            <p className="text-xs text-[#68645c] dark:text-[#b5afa4]">
              Stored PDFs
            </p>
            <p className="mt-1 font-serif text-2xl font-medium">
              {counts.docsCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-3.5 dark:border-[#312e29] dark:bg-[#191715]">
            <p className="text-xs text-[#68645c] dark:text-[#b5afa4]">Notes</p>
            <p className="mt-1 font-serif text-2xl font-medium">
              {counts.notesCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-3.5 dark:border-[#312e29] dark:bg-[#191715]">
            <p className="text-xs text-[#68645c] dark:text-[#b5afa4]">
              Used Storage
            </p>
            <p className="mt-1 font-serif text-2xl font-medium">
              {storage.supported ? formatFileSize(storage.usage) : "N/A"}
            </p>
          </div>
          <div className="rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-3.5 dark:border-[#312e29] dark:bg-[#191715]">
            <p className="text-xs text-[#68645c] dark:text-[#b5afa4]">
              Estimated Available
            </p>
            <p className="mt-1 font-serif text-2xl font-medium">
              {storage.supported ? formatFileSize(remainingStorage) : "N/A"}
            </p>
          </div>
        </div>

        {storage.supported && storage.quota > 0 && (
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-xs text-[#68645c] dark:text-[#b5afa4]">
              <span>Device storage quota usage</span>
              <span>
                {usagePercent}% of {formatFileSize(storage.quota)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#eeeae1] dark:bg-[#2f2c27]">
              <div
                className="h-full rounded-full bg-[#a65e3b] dark:bg-[#c8764f]"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Data Management & Backups */}
      <section className="rounded-2xl border border-[#eae6dd] bg-white p-5 sm:p-6 dark:border-[#312e29] dark:bg-[#201e1b]">
        <h2 className="font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
          Data Management & Backup
        </h2>

        {/* Device transfer explanation */}
        <div className="mt-3 flex items-start gap-3 rounded-xl border border-[#e9dfd3] bg-[#faf5ef] p-3.5 text-xs leading-relaxed text-[#5e5246] dark:border-[#3a2e25] dark:bg-[#251e18] dark:text-[#cfc2b4]">
          <Info
            size={16}
            className="mt-0.5 shrink-0 text-[#a65e3b] dark:text-[#c8764f]"
          />
          <p>
            All PDFs, reading progress, bookmarks, and notes stay strictly on
            this device in browser IndexedDB storage. Nothing is synced to any
            cloud server. Export a full <strong>.zip backup</strong> whenever
            you want to transfer your library to another device or browser.
          </p>
        </div>

        {busyAction && (
          <div className="mt-4 rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-3.5 dark:border-[#312e29] dark:bg-[#191715]">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-2">
                <LoaderCircle size={14} className="animate-spin text-[#a65e3b]" />
                {busyAction === "zip-export"
                  ? "Packaging full ZIP backup..."
                  : busyAction === "zip-import"
                  ? "Restoring backup into IndexedDB..."
                  : "Clearing local data..."}
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#e8e3d9] dark:bg-[#2f2c27]">
              <div
                className="h-full rounded-full bg-[#a65e3b] transition-all dark:bg-[#c8764f]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-5 space-y-4">
          {/* Complete Backup & Restore */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={handleExportFullZip}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#a65e3b] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#8d4d2f] disabled:opacity-50 dark:bg-[#c8764f] dark:hover:bg-[#b56640]"
            >
              <Archive size={16} />
              Export Full Backup (.zip)
            </button>

            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={handleExportMetadata}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#dfd9ce] bg-[#faf8f4] px-4 py-3 text-sm font-medium text-[#26241f] transition hover:bg-[#f2ede3] disabled:opacity-50 dark:border-[#34302a] dark:bg-[#191715] dark:text-[#efeae2]"
            >
              <FileJson size={16} className="text-[#a65e3b]" />
              Export Metadata (.json)
            </button>
          </div>

          {/* Import Backup */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-4 sm:flex-row sm:items-center dark:border-[#312e29] dark:bg-[#191715]">
            <div>
              <p className="text-sm font-medium text-[#26241f] dark:text-[#efeae2]">
                Import Backup Archive (.zip)
              </p>
              <p className="mt-0.5 text-xs text-[#68645c] dark:text-[#b5afa4]">
                Restore PDFs, metadata, bookmarks, reading progress, and notes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value)}
                aria-label="Restore mode"
                className="rounded-xl border border-[#dfd9ce] bg-white px-3 py-2 text-xs font-medium dark:border-[#34302a] dark:bg-[#201e1b]"
              >
                <option value="merge">Merge with existing</option>
                <option value="replace">Replace current library</option>
              </select>

              <input
                ref={importInputRef}
                type="file"
                accept=".zip,application/zip"
                className="hidden"
                onChange={handleImportZipFile}
              />
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#a65e3b] bg-white px-3.5 py-2 text-xs font-semibold text-[#a65e3b] transition hover:bg-[#a65e3b] hover:text-white disabled:opacity-50 dark:border-[#c8764f] dark:bg-[#201e1b] dark:text-[#c8764f] dark:hover:bg-[#c8764f] dark:hover:text-white"
              >
                <Upload size={14} />
                Choose .zip
              </button>
            </div>
          </div>

          {/* Export Individual PDF */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-4 sm:flex-row sm:items-center dark:border-[#312e29] dark:bg-[#191715]">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#26241f] dark:text-[#efeae2]">
                Export Individual PDF
              </p>
              <p className="mt-0.5 text-xs text-[#68645c] dark:text-[#b5afa4]">
                Download a single PDF file from local storage.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={effectiveExportDocId}
                onChange={(e) => setSelectedExportDocId(e.target.value)}
                disabled={counts.docs.length === 0}
                aria-label="Select PDF to export"
                className="max-w-[220px] rounded-xl border border-[#dfd9ce] bg-white px-3 py-2 text-xs font-medium disabled:opacity-50 dark:border-[#34302a] dark:bg-[#201e1b]"
              >
                {counts.docs.length === 0 ? (
                  <option value="">No PDFs stored</option>
                ) : (
                  counts.docs.map((doc) => (
                    <option key={doc.id} value={String(doc.id)}>
                      {doc.title || doc.name}
                    </option>
                  ))
                )}
              </select>

              <button
                type="button"
                disabled={counts.docs.length === 0 || Boolean(busyAction)}
                onClick={handleExportSinglePdf}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#dfd9ce] bg-white px-3.5 py-2 text-xs font-medium text-[#26241f] transition hover:border-[#a65e3b] hover:text-[#a65e3b] disabled:opacity-50 dark:border-[#34302a] dark:bg-[#201e1b] dark:text-[#efeae2]"
              >
                <Download size={14} />
                Download
              </button>
            </div>
          </div>

          {/* Danger Zone: Clear Data */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50/60 p-4 sm:flex-row sm:items-center dark:border-red-900/40 dark:bg-red-950/20">
            <div>
              <p className="text-sm font-medium text-red-700 dark:text-red-300">
                Clear All Application Data
              </p>
              <p className="mt-0.5 text-xs text-red-600/80 dark:text-red-400/80">
                Permanently deletes all PDFs, notes, bookmarks, reading history, and settings on this device.
              </p>
            </div>
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              <Trash2 size={14} />
              Clear Data
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        destructive
        loading={busyAction === "clear"}
        title="Clear all local library data?"
        description="This will permanently erase all uploaded PDFs, notes, bookmarks, reading progress, and preferences stored in IndexedDB on this device. Consider exporting a .zip backup first."
        confirmLabel="Yes, Clear Everything"
        onConfirm={handleClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </motion.div>
  );
}
