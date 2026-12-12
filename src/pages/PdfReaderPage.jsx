import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Document, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Bookmark,
  PanelRight,
  LoaderCircle,
  AlertCircle,
  MoveHorizontal,
} from "lucide-react";
import {
  getDocumentBlob,
  getDocumentById,
} from "../services/documentService.js";
import {
  getReadingProgress,
  saveReadingProgress,
} from "../services/readingProgressService.js";
import {
  isDocumentBookmarked,
  isPageBookmarked,
  toggleDocumentBookmark,
  togglePageBookmark,
} from "../services/bookmarkService.js";
import { useApp } from "../context/appContextValue.js";
import PdfPageSlot from "../components/reader/PdfPageSlot.jsx";
import ReaderSidePanel from "../components/reader/ReaderSidePanel.jsx";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function PdfReaderContent({ id }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings, showToast } = useApp();

  const readerRootRef = useRef(null);
  const viewerContainerRef = useRef(null);
  const pageElementsRef = useRef(new Map());
  const visibleOverlapRef = useRef(new Map());
  const programmaticLockUntilRef = useRef(0);
  const initialScrollDoneRef = useRef(false);
  const pendingProgressRef = useRef(null);

  const [docMeta, setDocMeta] = useState(null);
  const [objectUrl, setObjectUrl] = useState(null);
  const [loadingDoc, setLoadingDoc] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [priorityPage, setPriorityPage] = useState(1);
  const [pageInputDraft, setPageInputDraft] = useState(null);
  const [pageAspectRatio, setPageAspectRatio] = useState(1.414);

  const [fitWidthOverride, setFitWidthOverride] = useState(null);
  const [scaleOverride, setScaleOverride] = useState(null);
  const [containerWidth, setContainerWidth] = useState(800);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [docBookmarked, setDocBookmarked] = useState(false);
  const [pageBookmarked, setPageBookmarked] = useState(false);
  const [progressReady, setProgressReady] = useState(false);

  const fitWidth =
    fitWidthOverride !== null
      ? fitWidthOverride
      : settings.defaultZoom === "fit-width";
  const scale =
    scaleOverride !== null
      ? scaleOverride
      : settings.defaultZoom === "fit-width"
      ? 1
      : Number(settings.defaultZoom) || 1;

  // Measure available reader width cleanly without causing horizontal overflow
  useEffect(() => {
    const el = viewerContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) {
        const horizontalPadding = w < 640 ? 20 : 48;
        setContainerWidth(Math.max(240, w - horizontalPadding));
      }
    };
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [sidePanelOpen]);

  // Load PDF metadata, Blob -> Object URL, and saved reading progress
  useEffect(() => {
    let active = true;
    let createdUrl = null;

    async function load() {
      try {
        const [meta, blob, savedProgress, docBm] = await Promise.all([
          getDocumentById(id),
          getDocumentBlob(id),
          getReadingProgress(id).catch(() => null),
          isDocumentBookmarked(id).catch(() => false),
        ]);

        if (!active) return;

        if (!meta) {
          setLoadError("This document no longer exists in your library.");
          return;
        }
        if (!(blob instanceof Blob) || blob.size === 0) {
          setLoadError(
            "The PDF binary file could not be found or is empty in local storage."
          );
          return;
        }

        createdUrl = URL.createObjectURL(blob);
        setDocMeta(meta);
        setDocBookmarked(Boolean(docBm));
        setObjectUrl(createdUrl);

        const paramPage = Number(searchParams.get("page"));
        let startPage = 1;
        if (Number.isFinite(paramPage) && paramPage >= 1) {
          startPage = paramPage;
        } else if (
          settings.rememberLastPage !== false &&
          savedProgress?.currentPage >= 1
        ) {
          startPage = savedProgress.currentPage;
        }

        setCurrentPage(startPage);
        setPriorityPage(startPage);
        setProgressReady(true);
      } catch (err) {
        console.error("[PdfReader] IndexedDB retrieval error:", err);
        if (active) {
          setLoadError(err?.message || "Failed to load PDF from IndexedDB.");
        }
      } finally {
        if (active) {
          setLoadingDoc(false);
        }
      }
    }

    load();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Check page bookmark state when active page changes
  useEffect(() => {
    let active = true;
    isPageBookmarked(id, currentPage).then((res) => {
      if (active) setPageBookmarked(res);
    });
    return () => {
      active = false;
    };
  }, [id, currentPage]);

  // Debounced reading progress persistence to avoid excessive IndexedDB writes during scrolling
  useEffect(() => {
    if (!progressReady || !docMeta || numPages <= 0) return;

    const clampedPage = Math.min(Math.max(1, currentPage), numPages);
    pendingProgressRef.current = {
      pdfId: docMeta.id,
      currentPage: clampedPage,
      totalPages: numPages,
    };

    const timer = setTimeout(() => {
      const pending = pendingProgressRef.current;
      if (!pending) return;
      pendingProgressRef.current = null;
      saveReadingProgress(pending.pdfId, {
        currentPage: pending.currentPage,
        totalPages: pending.totalPages,
      }).catch(() => {});
    }, 450);

    return () => clearTimeout(timer);
  }, [progressReady, docMeta, currentPage, numPages]);

  // Flush any pending reading progress when leaving the reader
  useEffect(() => {
    return () => {
      const pending = pendingProgressRef.current;
      if (pending) {
        pendingProgressRef.current = null;
        saveReadingProgress(pending.pdfId, {
          currentPage: pending.currentPage,
          totalPages: pending.totalPages,
        }).catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const registerPageElement = useCallback((pageNum, el) => {
    if (el) {
      pageElementsRef.current.set(pageNum, el);
    } else {
      pageElementsRef.current.delete(pageNum);
      visibleOverlapRef.current.delete(pageNum);
    }
  }, []);

  const pickMostVisiblePage = useCallback(() => {
    let bestPage = null;
    let bestOverlap = -1;
    for (const [pageNum, overlap] of visibleOverlapRef.current.entries()) {
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestPage = pageNum;
      }
    }
    if (bestPage !== null && bestOverlap > 0) {
      setCurrentPage((prev) => (prev === bestPage ? prev : bestPage));
    }
  }, []);

  // Track currently visible page while scrolling via IntersectionObserver
  useEffect(() => {
    const root = viewerContainerRef.current;
    if (!root || numPages <= 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const pageNum = Number(entry.target.dataset.pageNumber);
          if (!Number.isFinite(pageNum)) continue;

          if (entry.isIntersecting && entry.rootBounds) {
            const overlap = Math.max(
              0,
              Math.min(entry.boundingClientRect.bottom, entry.rootBounds.bottom) -
                Math.max(entry.boundingClientRect.top, entry.rootBounds.top)
            );
            visibleOverlapRef.current.set(pageNum, overlap);
          } else {
            visibleOverlapRef.current.delete(pageNum);
          }
        }

        if (Date.now() >= programmaticLockUntilRef.current) {
          pickMostVisiblePage();
        }
      },
      {
        root,
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      }
    );

    for (const el of pageElementsRef.current.values()) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [numPages, pickMostVisiblePage]);

  // Secondary scroll-settled check to keep currentPage synced after rapid scrolling or programmatic jump
  useEffect(() => {
    const root = viewerContainerRef.current;
    if (!root || numPages <= 0) return;

    let settleTimer = null;
    const onScroll = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        if (Date.now() < programmaticLockUntilRef.current) return;

        const rootRect = root.getBoundingClientRect();
        let bestPage = null;
        let bestOverlap = -1;

        for (const [pageNum, el] of pageElementsRef.current.entries()) {
          const rect = el.getBoundingClientRect();
          const overlap = Math.max(
            0,
            Math.min(rect.bottom, rootRect.bottom) -
              Math.max(rect.top, rootRect.top)
          );
          if (overlap > bestOverlap) {
            bestOverlap = overlap;
            bestPage = pageNum;
          }
        }

        if (bestPage !== null && bestOverlap > 0) {
          setCurrentPage((prev) => (prev === bestPage ? prev : bestPage));
        }
      }, 120);
    };

    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(settleTimer);
      root.removeEventListener("scroll", onScroll);
    };
  }, [numPages]);

  const scrollToPage = useCallback(
    (target, behavior = "smooth") => {
      if (numPages <= 0) return;
      const next = Math.min(Math.max(1, Number(target) || 1), numPages);

      programmaticLockUntilRef.current =
        Date.now() + (behavior === "smooth" ? 650 : 250);
      setCurrentPage(next);
      setPriorityPage(next);
      setPageInputDraft(null);

      requestAnimationFrame(() => {
        const el = pageElementsRef.current.get(next);
        if (el) {
          el.scrollIntoView({ behavior, block: "start" });
        }
      });
    },
    [numPages]
  );

  // Restore last read position once page containers are mounted
  useEffect(() => {
    if (numPages <= 0 || initialScrollDoneRef.current) return;
    initialScrollDoneRef.current = true;

    if (currentPage > 1) {
      const clamped = Math.min(currentPage, numPages);
      programmaticLockUntilRef.current = Date.now() + 500;
      requestAnimationFrame(() => {
        const el = pageElementsRef.current.get(clamped);
        if (el) {
          el.scrollIntoView({ behavior: "auto", block: "start" });
        }
      });
    }
  }, [numPages, currentPage]);

  // Keyboard navigation (Left / Right arrows scroll to previous / next page)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowRight") {
        scrollToPage(currentPage + 1);
      } else if (e.key === "ArrowLeft") {
        scrollToPage(currentPage - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentPage, scrollToPage]);

  function handleDocumentLoadSuccess(pdf) {
    const loadedTotal = pdf?.numPages || 0;
    setNumPages(loadedTotal);

    const clamped = Math.min(Math.max(1, currentPage), loadedTotal || 1);
    if (clamped !== currentPage) {
      setCurrentPage(clamped);
    }
    setPriorityPage(clamped);

    if (pdf && loadedTotal > 0) {
      pdf
        .getPage(1)
        .then((firstPage) => {
          const vp = firstPage.getViewport({ scale: 1 });
          if (vp?.width > 0 && vp?.height > 0) {
            setPageAspectRatio(vp.height / vp.width);
          }
        })
        .catch(() => {});
    }

    if (docMeta) {
      saveReadingProgress(docMeta.id, {
        currentPage: clamped,
        totalPages: loadedTotal,
        touchOpened: true,
      }).catch(() => {});
    }
  }

  function handleZoomIn() {
    programmaticLockUntilRef.current = Date.now() + 300;
    setFitWidthOverride(false);
    setScaleOverride(Math.min(2.5, Number((scale + 0.15).toFixed(2))));
  }

  function handleZoomOut() {
    programmaticLockUntilRef.current = Date.now() + 300;
    setFitWidthOverride(false);
    setScaleOverride(Math.max(0.5, Number((scale - 0.15).toFixed(2))));
  }

  function handleFitWidth() {
    programmaticLockUntilRef.current = Date.now() + 300;
    setFitWidthOverride(true);
    setScaleOverride(1);
  }

  async function handleToggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await readerRootRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      showToast({
        type: "info",
        title: "Fullscreen unavailable",
        description: "Your browser blocked fullscreen mode.",
      });
    }
  }

  async function handleToggleDocBookmark() {
    if (!docMeta) return;
    const added = await toggleDocumentBookmark(docMeta.id);
    setDocBookmarked(added);
    showToast({
      type: "success",
      title: added ? "Document bookmarked" : "Document bookmark removed",
    });
  }

  async function handleTogglePageBookmark() {
    if (!docMeta) return;
    const added = await togglePageBookmark(docMeta.id, currentPage);
    setPageBookmarked(added);
    showToast({
      type: "success",
      title: added
        ? `Bookmarked page ${currentPage}`
        : `Removed bookmark on page ${currentPage}`,
    });
  }

  function handlePageFormSubmit(e) {
    e.preventDefault();
    scrollToPage(pageInputDraft ?? currentPage);
  }

  const pageWidth = useMemo(() => {
    const fitted = Math.min(containerWidth, 940);
    return fitWidth ? fitted : Math.round(fitted * scale);
  }, [containerWidth, fitWidth, scale]);

  const estimatedPageHeight = useMemo(
    () => Math.round(pageWidth * pageAspectRatio),
    [pageWidth, pageAspectRatio]
  );

  const pageNumbers = useMemo(
    () => Array.from({ length: numPages }, (_, idx) => idx + 1),
    [numPages]
  );

  const progressPercent =
    numPages > 0 ? Math.min(100, Math.round((currentPage / numPages) * 100)) : 0;

  return (
    <div
      ref={readerRootRef}
      className="flex h-screen flex-col overflow-hidden bg-[var(--bg-reader)] text-[var(--text-primary)]"
    >
      {/* Focused Reader Toolbar */}
      <header className="relative shrink-0 border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 sm:px-4">
        <div className="flex h-12 items-center justify-between gap-2">
          {/* Left: Back & Document Title */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/documents")}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Library</span>
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-[13px] font-medium sm:text-sm">
                {docMeta?.title ||
                  (loadError ? "Document unavailable" : "Loading PDF...")}
              </h1>
            </div>
          </div>

          {/* Center: Page Controls */}
          <div className="flex h-8 items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-1">
            <button
              type="button"
              onClick={() => scrollToPage(currentPage - 1)}
              disabled={currentPage <= 1 || numPages === 0}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-35"
              title="Previous page"
              aria-label="Previous page"
            >
              <ChevronLeft size={15} />
            </button>

            <form
              onSubmit={handlePageFormSubmit}
              className="flex items-center gap-1 px-1 text-xs tabular-nums"
            >
              <input
                type="number"
                min={1}
                max={numPages || 1}
                value={pageInputDraft ?? String(currentPage)}
                onChange={(e) => setPageInputDraft(e.target.value)}
                onBlur={() => {
                  if (pageInputDraft !== null) scrollToPage(pageInputDraft);
                }}
                aria-label="Current page number"
                className="h-6 w-11 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-1 text-center text-xs font-medium focus:border-[var(--accent)]"
              />
              <span className="text-[var(--text-muted)]">/ {numPages || "—"}</span>
            </form>

            <button
              type="button"
              onClick={() => scrollToPage(currentPage + 1)}
              disabled={currentPage >= numPages || numPages === 0}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] disabled:opacity-35"
              title="Next page"
              aria-label="Next page"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          {/* Right: Zoom, Bookmarks, Fullscreen, Notes Panel */}
          <div className="flex items-center gap-1.5">
            <div className="hidden h-8 items-center gap-0.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] px-1 md:flex">
              <button
                type="button"
                onClick={handleZoomOut}
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut size={14} />
              </button>
              <span className="min-w-[42px] text-center text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
                {fitWidth ? "Fit" : `${Math.round(scale * 100)}%`}
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                onClick={handleFitWidth}
                className={`inline-flex h-6 items-center justify-center rounded px-1.5 text-[11px] font-medium transition-colors ${
                  fitWidth
                    ? "bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                }`}
                title="Fit page to width"
                aria-label="Fit width"
              >
                <MoveHorizontal size={13} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleTogglePageBookmark}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                pageBookmarked
                  ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
              title={
                pageBookmarked
                  ? `Remove bookmark on page ${currentPage}`
                  : `Bookmark page ${currentPage}`
              }
              aria-label="Bookmark current page"
            >
              <Bookmark
                size={15}
                className={pageBookmarked ? "fill-current" : ""}
              />
            </button>

            <button
              type="button"
              onClick={handleToggleDocBookmark}
              className={`hidden h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors sm:inline-flex ${
                docBookmarked
                  ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
              title="Bookmark whole document"
            >
              {docBookmarked ? "Saved" : "Save PDF"}
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="hidden h-8 w-8 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:inline-flex"
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>

            <button
              type="button"
              onClick={() => setSidePanelOpen((o) => !o)}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                sidePanelOpen
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--text-on-accent)]"
                  : "border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
              title="Toggle notes & bookmarks panel"
              aria-label="Toggle notes and bookmarks panel"
            >
              <PanelRight size={15} />
            </button>
          </div>
        </div>

        {/* Flush Hairline Reading Progress */}
        <div
          className="absolute right-0 bottom-0 left-0 h-[2px] bg-transparent"
          aria-label={`Reading progress ${progressPercent}%`}
        >
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Mobile Zoom & Fullscreen Strip */}
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 md:hidden">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            className="rounded p-1 text-[var(--text-secondary)]"
            aria-label="Zoom out"
          >
            <ZoomOut size={14} />
          </button>
          <span className="min-w-[40px] text-center text-xs font-medium tabular-nums">
            {fitWidth ? "Fit" : `${Math.round(scale * 100)}%`}
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="rounded p-1 text-[var(--text-secondary)]"
            aria-label="Zoom in"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            onClick={handleFitWidth}
            className={`ml-1 rounded border px-2 py-0.5 text-[11px] font-medium ${
              fitWidth
                ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border-default)] text-[var(--text-secondary)]"
            }`}
          >
            Fit Width
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {progressPercent}%
          </span>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="rounded p-1 text-[var(--text-secondary)]"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Scrollable Continuous PDF Viewport + Side Panel */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          ref={viewerContainerRef}
          className={`flex-1 overflow-y-auto px-2.5 py-5 sm:px-6 sm:py-6 ${
            fitWidth ? "overflow-x-hidden" : "overflow-x-auto"
          }`}
        >
          {loadingDoc ? (
            <div className="flex h-full flex-col items-center justify-center gap-2.5 text-[var(--text-secondary)]">
              <LoaderCircle size={24} className="animate-spin text-[var(--accent)]" />
              <p className="text-sm">Opening PDF...</p>
            </div>
          ) : loadError ? (
            <div className="surface-card mx-auto mt-16 max-w-md p-6 text-center">
              <AlertCircle
                size={28}
                className="mx-auto text-[var(--danger)]"
              />
              <h2 className="mt-3 text-base font-semibold">
                Could not open document
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => navigate("/documents")}
                className="btn-primary mt-5"
              >
                Back to Library
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Document
                key={objectUrl}
                file={objectUrl}
                suspense={false}
                onLoadSuccess={handleDocumentLoadSuccess}
                onLoadError={(err) => {
                  console.error("[PdfReader] React PDF onLoadError:", err);
                  setLoadError(
                    err?.message || "Failed to parse this PDF document."
                  );
                }}
                onSourceError={(err) => {
                  console.error("[PdfReader] PDF.js source/worker error:", err);
                  setLoadError(
                    err?.message || "Failed to load PDF source or worker."
                  );
                }}
                loading={
                  <div className="flex items-center gap-2 py-20 text-sm text-[var(--text-secondary)]">
                    <LoaderCircle size={18} className="animate-spin" />
                    Rendering PDF pages...
                  </div>
                }
                error={
                  <div className="surface-card p-5 text-center text-sm text-[var(--danger)]">
                    Failed to render this PDF document.
                  </div>
                }
              >
                {numPages > 0 && (
                  <div className="flex flex-col items-center gap-5 pb-8">
                    {pageNumbers.map((pageNum) => (
                      <PdfPageSlot
                        key={pageNum}
                        pageNumber={pageNum}
                        pageWidth={pageWidth}
                        estimatedHeight={estimatedPageHeight}
                        scrollRootRef={viewerContainerRef}
                        registerPageElement={registerPageElement}
                        forceRender={
                          numPages <= 12 ||
                          Math.abs(pageNum - priorityPage) <= 2
                        }
                      />
                    ))}
                  </div>
                )}
              </Document>
            </div>
          )}
        </div>

        {sidePanelOpen && docMeta && (
          <ReaderSidePanel
            pdfId={docMeta.id}
            category={docMeta.category}
            currentPage={currentPage}
            onJumpToPage={scrollToPage}
            onClose={() => setSidePanelOpen(false)}
          />
        )}
      </div>
    </div>
  );
}

export default function PdfReaderPage() {
  const { id } = useParams();
  return <PdfReaderContent key={id} id={id} />;
}
