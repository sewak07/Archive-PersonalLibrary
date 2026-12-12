import { useEffect, useRef, useState } from "react";
import {
  Sun,
  Moon,
  Monitor,
  Download,
  Upload,
  Trash2,
  FileJson,
  Archive,
  Info,
  LoaderCircle,
  Smartphone,
  RefreshCw,
  CheckCircle2,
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
  const {
    settings,
    updateSettings,
    showToast,
    isOnline,
    canInstall,
    isInstalled,
    promptInstall,
    pwaNeedRefresh,
    applyPwaUpdate,
    checkForUpdates,
  } = useApp();
  const importInputRef = useRef(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const [storage, setStorage] = useState({
    supported: false,
    usage: 0,
    quota: 0,
  });
  const [selectedExportDocId, setSelectedExportDocId] = useState("");
  const [importMode, setImportMode] = useState("merge");
  const [busyAction, setBusyAction] = useState(null);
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

  const effectiveExportDocId = counts.docs.some(
    (d) => String(d.id) === selectedExportDocId
  )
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
        title: "Backup exported",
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
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="border-b border-[var(--border-default)] pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Manage appearance, reader preferences, device storage, and full library backups.
        </p>
      </div>

      {/* Appearance */}
      <section className="grid grid-cols-1 gap-4 border-b border-[var(--border-default)] pb-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Appearance
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Select light, dark, or match your system color scheme.
          </p>
        </div>

        <div className="md:col-span-8">
          <div className="surface-card grid grid-cols-3 divide-x divide-[var(--border-default)] overflow-hidden p-1">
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
                  className={`flex h-9 items-center justify-center gap-2 rounded text-xs font-medium ${
                    active
                      ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon size={15} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Reading Preferences */}
      <section className="grid grid-cols-1 gap-4 border-b border-[var(--border-default)] pb-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Reading Preferences
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Default zoom and position behavior in the continuous PDF reader.
          </p>
        </div>

        <div className="md:col-span-8">
          <div className="surface-card divide-y divide-[var(--border-default)]">
            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Default Zoom
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Initial scale when opening a PDF document.
                </p>
              </div>
              <select
                value={String(settings.defaultZoom)}
                onChange={(e) => {
                  const val = e.target.value;
                  updateSettings({
                    defaultZoom:
                      val === "fit-width" ? "fit-width" : Number(val),
                  });
                }}
                aria-label="Default zoom"
                className="input-field h-9 w-full sm:w-48"
              >
                <option value="fit-width">Fit Width</option>
                <option value="0.75">75%</option>
                <option value="1">100%</option>
                <option value="1.25">125%</option>
                <option value="1.5">150%</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Remember last read page
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Restore your previous scroll position when reopening a PDF.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.rememberLastPage !== false}
                onChange={(e) =>
                  updateSettings({ rememberLastPage: e.target.checked })
                }
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Application & Offline Status */}
      <section className="grid grid-cols-1 gap-4 border-b border-[var(--border-default)] pb-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            App &amp; Offline
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Install Archive on your device and check for application updates.
          </p>
        </div>

        <div className="md:col-span-8">
          <div className="surface-card divide-y divide-[var(--border-default)]">
            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Desktop &amp; Mobile Installation
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {isInstalled
                    ? "Archive is running as an installed standalone application."
                    : canInstall
                    ? "Archive can be installed directly onto this device."
                    : "To install manually, use your browser's address bar install icon or menu (Install App / Add to Home Screen)."}
                </p>
              </div>
              {isInstalled ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--success)]">
                  <CheckCircle2 size={14} />
                  Installed
                </span>
              ) : canInstall ? (
                <button
                  type="button"
                  onClick={promptInstall}
                  className="btn-primary h-9 shrink-0 text-xs"
                >
                  <Smartphone size={14} />
                  Install Archive
                </button>
              ) : null}
            </div>

            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Offline Cache &amp; Updates
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {pwaNeedRefresh
                    ? "A new version is ready to activate. Updating preserves all IndexedDB PDFs and notes."
                    : isOnline
                    ? "App shell cached locally. Your PDFs stay stored in IndexedDB."
                    : "Currently offline. Cached app shell and local IndexedDB are active."}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {pwaNeedRefresh ? (
                  <button
                    type="button"
                    onClick={applyPwaUpdate}
                    className="btn-primary h-9 text-xs"
                  >
                    <RefreshCw size={14} />
                    Update &amp; Reload
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={checkingUpdate || !isOnline}
                    onClick={async () => {
                      setCheckingUpdate(true);
                      await checkForUpdates();
                      setCheckingUpdate(false);
                    }}
                    className="btn-secondary h-9 text-xs"
                  >
                    <RefreshCw
                      size={14}
                      className={checkingUpdate ? "animate-spin" : ""}
                    />
                    {checkingUpdate ? "Checking..." : "Check for Updates"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Local Storage */}
      <section className="grid grid-cols-1 gap-4 border-b border-[var(--border-default)] pb-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Local Storage
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Browser IndexedDB usage and stored library records on this device.
          </p>
        </div>

        <div className="md:col-span-8">
          <div className="surface-card overflow-hidden">
            <div className="grid grid-cols-2 divide-x divide-y divide-[var(--border-default)] sm:grid-cols-4 sm:divide-y-0">
              <div className="p-4">
                <p className="text-xs text-[var(--text-secondary)]">PDFs</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {counts.docsCount}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[var(--text-secondary)]">Notes</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {counts.notesCount}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[var(--text-secondary)]">Used</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {storage.supported ? formatFileSize(storage.usage) : "N/A"}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[var(--text-secondary)]">
                  Available
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {storage.supported ? formatFileSize(remainingStorage) : "N/A"}
                </p>
              </div>
            </div>

            {storage.supported && storage.quota > 0 && (
              <div className="border-t border-[var(--border-default)] px-4 py-3">
                <div className="mb-1.5 flex justify-between text-xs tabular-nums text-[var(--text-secondary)]">
                  <span>Browser quota usage</span>
                  <span>
                    {usagePercent}% of {formatFileSize(storage.quota)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Data Management & Backups */}
      <section className="grid grid-cols-1 gap-4 pb-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Backup & Data
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Export and restore your entire library for safekeeping or device transfers.
          </p>
        </div>

        <div className="space-y-4 md:col-span-8">
          <div className="flex items-start gap-2.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <Info
              size={15}
              className="mt-0.5 shrink-0 text-[var(--text-muted)]"
            />
            <p>
              All PDFs, cover images, reading progress, bookmarks, and notes are
              stored strictly on this device. Export a complete{" "}
              <strong>.zip backup</strong> to transfer your library to another
              device or browser.
            </p>
          </div>

          {busyAction && (
            <div className="surface-card p-3.5">
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                <span className="flex items-center gap-2">
                  <LoaderCircle
                    size={14}
                    className="animate-spin text-[var(--accent)]"
                  />
                  {busyAction === "zip-export"
                    ? "Creating full .zip backup..."
                    : busyAction === "zip-import"
                    ? "Restoring backup..."
                    : "Clearing local data..."}
                </span>
                <span className="tabular-nums">{progressPercent}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="surface-card divide-y divide-[var(--border-default)]">
            {/* Full ZIP Backup */}
            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Full Library Backup (.zip)
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Includes all PDFs, covers, metadata, notes, bookmarks, and progress.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={handleExportFullZip}
                  className="btn-primary h-9 text-xs"
                >
                  <Archive size={14} />
                  Export .zip
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={handleExportMetadata}
                  className="btn-secondary h-9 text-xs"
                >
                  <FileJson size={14} />
                  JSON
                </button>
              </div>
            </div>

            {/* Import Backup */}
            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Restore Backup (.zip)
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Import a previously exported Archive backup file.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <select
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value)}
                  aria-label="Restore mode"
                  className="input-field h-9 w-auto text-xs"
                >
                  <option value="merge">Merge</option>
                  <option value="replace">Replace all</option>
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
                  className="btn-secondary h-9 text-xs"
                >
                  <Upload size={14} />
                  Import .zip
                </button>
              </div>
            </div>

            {/* Export Single PDF */}
            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Export Single PDF
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Download an individual PDF file from IndexedDB.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <select
                  value={effectiveExportDocId}
                  onChange={(e) => setSelectedExportDocId(e.target.value)}
                  disabled={counts.docs.length === 0}
                  aria-label="Select PDF to export"
                  className="input-field h-9 max-w-[200px] text-xs"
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
                  className="btn-secondary h-9 text-xs"
                >
                  <Download size={14} />
                  Download
                </button>
              </div>
            </div>

            {/* Clear Data */}
            <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[var(--danger)]">
                  Clear Application Data
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Permanently remove all PDFs, covers, notes, bookmarks, and settings.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => setConfirmClearOpen(true)}
                className="btn-danger h-9 shrink-0 text-xs"
              >
                <Trash2 size={14} />
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClearOpen}
        destructive
        loading={busyAction === "clear"}
        title="Clear all local library data?"
        description="This permanently erases all uploaded PDFs, cover images, notes, bookmarks, reading progress, and preferences stored on this device. Export a .zip backup first if you want to keep a copy."
        confirmLabel="Clear Everything"
        onConfirm={handleClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
