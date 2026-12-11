import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Page } from "react-pdf";
import { LoaderCircle } from "lucide-react";

const PdfPageSlot = memo(function PdfPageSlot({
  pageNumber,
  pageWidth,
  estimatedHeight,
  scrollRootRef,
  registerPageElement,
  forceRender = false,
}) {
  const slotRef = useRef(null);
  const [isNearViewport, setIsNearViewport] = useState(forceRender);
  const [renderedDimensions, setRenderedDimensions] = useState(null);

  const setRefs = useCallback(
    (el) => {
      slotRef.current = el;
      registerPageElement?.(pageNumber, el);
    },
    [pageNumber, registerPageElement]
  );

  // Windowed rendering: mount canvas/textLayer only when near the visible viewport
  useEffect(() => {
    const el = slotRef.current;
    const root = scrollRootRef?.current || null;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsNearViewport(entry.isIntersecting);
        }
      },
      {
        root,
        rootMargin: "900px 0px",
        threshold: 0,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollRootRef]);

  const shouldRenderPage = forceRender || isNearViewport;

  // Preserve exact aspect ratio across zoom changes using measured page ratio when available
  const aspectRatio =
    renderedDimensions && renderedDimensions.width > 0
      ? renderedDimensions.height / renderedDimensions.width
      : estimatedHeight / Math.max(pageWidth, 1);

  const placeholderHeight = Math.max(
    180,
    Math.round(pageWidth * aspectRatio)
  );

  const handlePageLoadSuccess = useCallback((page) => {
    if (page?.originalWidth && page?.originalHeight) {
      setRenderedDimensions({
        width: page.originalWidth,
        height: page.originalHeight,
      });
    }
  }, []);

  return (
    <div
      ref={setRefs}
      data-page-number={pageNumber}
      style={{
        width: pageWidth,
        minHeight: placeholderHeight,
      }}
      className="mx-auto shrink-0 overflow-hidden rounded-lg border border-[#e3ddd2] bg-white shadow-md dark:border-[#2e2b26]"
    >
      {shouldRenderPage ? (
        <Page
          pageNumber={pageNumber}
          width={pageWidth}
          suspense={false}
          renderTextLayer
          renderAnnotationLayer
          onLoadSuccess={handlePageLoadSuccess}
          onLoadError={(err) => {
            console.error(`[PdfReader] Page ${pageNumber} load error:`, err);
          }}
          onRenderError={(err) => {
            console.error(`[PdfReader] Page ${pageNumber} render error:`, err);
          }}
          loading={
            <div
              style={{ height: placeholderHeight }}
              className="flex items-center justify-center gap-2 bg-white text-xs text-[#938e84]"
            >
              <LoaderCircle size={16} className="animate-spin text-[#a65e3b]" />
              <span>Loading page {pageNumber}...</span>
            </div>
          }
        />
      ) : (
        <div
          style={{ height: placeholderHeight }}
          className="flex items-center justify-center bg-white text-xs text-[#b5afa4]"
        >
          Page {pageNumber}
        </div>
      )}
    </div>
  );
});

export default PdfPageSlot;
