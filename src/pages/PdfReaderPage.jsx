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
      className="flex h-screen flex-col overflow-hidden bg-[#f3efe7] text-[#26241f] dark:bg-[#121110] dark:text-[#efeae2]"
    >
      {/* Reader Header */}
      <header className="shrink-0 border-b border-[#e5dfd3] bg-white/95 px-3 py-2.5 backdrop-blur-md sm:px-5 dark:border-[#2d2a25] dark:bg-[#1c1a17]/95">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/documents")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#eae6dd] bg-[#faf8f4] px-3 py-1.5 text-xs font-medium text-[#26241f] transition hover:bg-[#efeae0] dark:border-[#312e29] dark:bg-[#24211d] dark:text-[#efeae2] dark:hover:bg-[#2e2a25]"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Library</span>
            </button>

            <div className="min-w-0">
              <h1 className="truncate font-serif text-base font-medium sm:text-lg">
                {docMeta?.title ||
                  (loadError ? "Document unavailable" : "Loading PDF...")}
              </h1>
              {docMeta?.category && (
                <p className="hidden text-[11px] text-[#938e84] sm:block">
                  {docMeta.category}
                  {docMeta.author ? ` • ${docMeta.author}` : ""}
                </p>
              )}
            </div>
          </div>

          {/* Page Navigation Controls */}
          <div className="flex items-center gap-1.5 rounded-xl border border-[#eae6dd] bg-[#faf8f4] px-2 py-1 dark:border-[#312e29] dark:bg-[#24211d]">
            <button
              type="button"
              onClick={() => scrollToPage(currentPage - 1)}
              disabled={currentPage <= 1 || numPages === 0}
              className="rounded-lg p-1.5 text-[#68645c] transition hover:bg-white disabled:opacity-35 dark:text-[#b5afa4] dark:hover:bg-[#2f2b26]"
              title="Previous page"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>

            <form
              onSubmit={handlePageFormSubmit}
              className="flex items-center gap-1 text-xs"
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
                className="w-12 rounded-md border border-[#dfd9ce] bg-white px-1.5 py-1 text-center text-xs font-medium outline-none focus:border-[#a65e3b] dark:border-[#34302a] dark:bg-[#191715]"
              />
              <span className="text-[#938e84]">/ {numPages || "—"}</span>
            </form>

            <button
              type="button"
              onClick={() => scrollToPage(currentPage + 1)}
              disabled={currentPage >= numPages || numPages === 0}
              className="rounded-lg p-1.5 text-[#68645c] transition hover:bg-white disabled:opacity-35 dark:text-[#b5afa4] dark:hover:bg-[#2f2b26]"
              title="Next page"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Zoom, Bookmarks, Fullscreen, Side Panel */}
          <div className="flex items-center gap-1.5">
            <div className="hidden items-center gap-1 rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-1 md:flex dark:border-[#312e29] dark:bg-[#24211d]">
              <button
                type="button"
                onClick={handleZoomOut}
                className="rounded-lg p-1.5 text-[#68645c] hover:bg-white dark:text-[#b5afa4] dark:hover:bg-[#2f2b26]"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut size={15} />
              </button>
              <span className="min-w-[44px] text-center text-[11px] font-medium text-[#68645c] dark:text-[#b5afa4]">
                {fitWidth ? "Fit" : `${Math.round(scale * 100)}%`}
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                className="rounded-lg p-1.5 text-[#68645c] hover:bg-white dark:text-[#b5afa4] dark:hover:bg-[#2f2b26]"
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomIn size={15} />
              </button>
              <button
                type="button"
                onClick={handleFitWidth}
                className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  fitWidth
                    ? "bg-white text-[#a65e3b] shadow-xs dark:bg-[#2f2b26] dark:text-[#c8764f]"
                    : "text-[#68645c] hover:bg-white dark:text-[#b5afa4]"
                }`}
                title="Fit page to width"
                aria-label="Fit width"
              >
                <MoveHorizontal size={14} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleTogglePageBookmark}
              className={`rounded-xl border p-2 transition ${
                pageBookmarked
                  ? "border-[#a65e3b]/40 bg-[#f6ebe3] text-[#a65e3b] dark:border-[#c8764f]/40 dark:bg-[#2d221b] dark:text-[#c8764f]"
                  : "border-[#eae6dd] bg-[#faf8f4] text-[#68645c] hover:bg-[#efeae0] dark:border-[#312e29] dark:bg-[#24211d] dark:text-[#b5afa4]"
              }`}
              title={
                pageBookmarked
                  ? `Remove bookmark on page ${currentPage}`
                  : `Bookmark page ${currentPage}`
              }
              aria-label="Bookmark current page"
            >
              <Bookmark
                size={16}
                className={pageBookmarked ? "fill-current" : ""}
              />
            </button>

            <button
              type="button"
              onClick={handleToggleDocBookmark}
              className={`hidden rounded-xl border px-2.5 py-1.5 text-xs font-medium transition sm:inline-flex sm:items-center sm:gap-1.5 ${
                docBookmarked
                  ? "border-[#a65e3b]/40 bg-[#f6ebe3] text-[#a65e3b] dark:border-[#c8764f]/40 dark:bg-[#2d221b] dark:text-[#c8764f]"
                  : "border-[#eae6dd] bg-[#faf8f4] text-[#68645c] hover:bg-[#efeae0] dark:border-[#312e29] dark:bg-[#24211d] dark:text-[#b5afa4]"
              }`}
              title="Bookmark whole document"
            >
              {docBookmarked ? "Saved" : "Save PDF"}
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="hidden rounded-xl border border-[#eae6dd] bg-[#faf8f4] p-2 text-[#68645c] transition hover:bg-[#efeae0] sm:inline-flex dark:border-[#312e29] dark:bg-[#24211d] dark:text-[#b5afa4]"
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setSidePanelOpen((o) => !o)}
              className={`rounded-xl border p-2 transition ${
                sidePanelOpen
                  ? "border-[#a65e3b] bg-[#a65e3b] text-white dark:border-[#c8764f] dark:bg-[#c8764f]"
                  : "border-[#eae6dd] bg-[#faf8f4] text-[#68645c] hover:bg-[#efeae0] dark:border-[#312e29] dark:bg-[#24211d] dark:text-[#b5afa4]"
              }`}
              title="Toggle notes & bookmarks panel"
              aria-label="Toggle notes and bookmarks panel"
            >
              <PanelRight size={16} />
            </button>
          </div>
        </div>

        {/* Reading Progress Bar */}
        <div className="mt-2 flex items-center gap-3">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#eae4d9] dark:bg-[#2b2823]">
            <div
              className="h-full rounded-full bg-[#a65e3b] transition-all duration-300 dark:bg-[#c8764f]"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-[#938e84]">
            {progressPercent}%
          </span>
        </div>
      </header>

      {/* Mobile Zoom & Fullscreen Controls */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#e5dfd3] bg-[#faf8f4] px-3 py-1.5 md:hidden dark:border-[#2d2a25] dark:bg-[#191715]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            className="rounded-lg p-1.5 text-[#68645c] dark:text-[#b5afa4]"
            aria-label="Zoom out"
          >
            <ZoomOut size={15} />
          </button>
          <span className="min-w-[42px] text-center text-xs font-medium">
            {fitWidth ? "Fit" : `${Math.round(scale * 100)}%`}
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="rounded-lg p-1.5 text-[#68645c] dark:text-[#b5afa4]"
            aria-label="Zoom in"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            onClick={handleFitWidth}
            className="ml-1 rounded-lg border border-[#dfd9ce] px-2 py-0.5 text-[11px] font-medium dark:border-[#34302a]"
          >
            Fit Width
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          className="rounded-lg p-1.5 text-[#68645c] dark:text-[#b5afa4]"
          aria-label="Toggle fullscreen"
        >
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>

      {/* Scrollable Continuous PDF Viewport + Optional Side Panel */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          ref={viewerContainerRef}
          className={`flex-1 overflow-y-auto px-2.5 py-5 sm:px-6 sm:py-6 ${
            fitWidth ? "overflow-x-hidden" : "overflow-x-auto"
          }`}
        >
          {loadingDoc ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-[#68645c]">
              <LoaderCircle size={28} className="animate-spin text-[#a65e3b]" />
              <p className="text-sm">Opening PDF from IndexedDB...</p>
            </div>
          ) : loadError ? (
            <div className="mx-auto mt-16 max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm dark:border-red-900/50 dark:bg-[#201e1b]">
              <AlertCircle
                size={32}
                className="mx-auto text-red-600 dark:text-red-400"
              />
              <h2 className="mt-3 font-serif text-xl font-medium">
                Could not open document
              </h2>
              <p className="mt-2 text-sm text-[#68645c] dark:text-[#b5afa4]">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => navigate("/documents")}
                className="mt-5 rounded-xl bg-[#a65e3b] px-4 py-2 text-sm font-medium text-white"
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
                  <div className="flex items-center gap-2 py-20 text-sm text-[#68645c]">
                    <LoaderCircle size={20} className="animate-spin" />
                    Rendering PDF pages...
                  </div>
                }
                error={
                  <div className="rounded-xl border border-red-200 bg-white p-5 text-center text-sm text-red-700 dark:border-red-900/50 dark:bg-[#201e1b] dark:text-red-300">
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
