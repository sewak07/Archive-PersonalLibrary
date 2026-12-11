import { useEffect, useState } from "react";
import { getDocumentCoverBlob } from "../services/documentService.js";

// Ref-counted cache so filtering/sorting/view-toggling reuses existing Object URLs
// without re-reading Blobs from IndexedDB, and revokes them once unmounted.
const coverUrlCache = new Map();

function acquireCoverEntry(cacheKey, documentId) {
  let entry = coverUrlCache.get(cacheKey);
  if (entry) {
    if (entry.revokeTimer) {
      clearTimeout(entry.revokeTimer);
      entry.revokeTimer = null;
    }
    entry.refs += 1;
    return entry;
  }

  const promise = getDocumentCoverBlob(documentId)
    .then((blob) => {
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      const current = coverUrlCache.get(cacheKey);
      if (!current || current.disposed) {
        URL.revokeObjectURL(url);
        return null;
      }
      current.url = url;
      return url;
    })
    .catch(() => null);

  entry = {
    url: null,
    refs: 1,
    revokeTimer: null,
    disposed: false,
    promise,
  };
  coverUrlCache.set(cacheKey, entry);
  return entry;
}

function releaseCoverEntry(cacheKey) {
  const entry = coverUrlCache.get(cacheKey);
  if (!entry) return;
  entry.refs = Math.max(0, entry.refs - 1);
  if (entry.refs === 0) {
    entry.revokeTimer = setTimeout(() => {
      const latest = coverUrlCache.get(cacheKey);
      if (latest && latest.refs === 0) {
        latest.disposed = true;
        if (latest.url) {
          URL.revokeObjectURL(latest.url);
        }
        coverUrlCache.delete(cacheKey);
      }
    }, 1500);
  }
}

export function useCoverImageUrl(documentId, hasCover, coverUpdatedAt) {
  const cacheKey =
    documentId && hasCover ? `${documentId}:${coverUpdatedAt || "1"}` : null;

  const [resolved, setResolved] = useState({ key: null, url: null });

  useEffect(() => {
    if (!cacheKey || !documentId) return;

    let active = true;
    const entry = acquireCoverEntry(cacheKey, documentId);

    if (entry.url) {
      Promise.resolve(entry.url).then((url) => {
        if (active) setResolved({ key: cacheKey, url });
      });
    } else {
      entry.promise.then((url) => {
        if (active) setResolved({ key: cacheKey, url });
      });
    }

    return () => {
      active = false;
      releaseCoverEntry(cacheKey);
    };
  }, [cacheKey, documentId]);

  if (!cacheKey) return null;
  return resolved.key === cacheKey ? resolved.url : null;
}
