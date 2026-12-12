import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { LoaderCircle } from "lucide-react";

import AppShell from "./components/layouts/AppShell.jsx";
import ToastContainer from "./components/common/ToastContainer.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import DocumentsPage from "./pages/DocumentsPage.jsx";
import BookmarksPage from "./pages/BookmarksPage.jsx";
import RecentlyOpenedPage from "./pages/RecentlyOpenedPage.jsx";
import NotesPage from "./pages/NotesPage.jsx";
import SearchPage from "./pages/SearchPage.jsx";

const PdfReaderPage = lazy(() => import("./pages/PdfReaderPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-[var(--text-secondary)]">
      <LoaderCircle size={20} className="mr-2.5 animate-spin text-[var(--text-muted)]" />
      <span className="text-sm">Loading...</span>
    </div>
  );
}

function ShellLayout() {
  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>
        <Outlet />
      </Suspense>
    </AppShell>
  );
}

function ReaderLayout() {
  return (
    <>
      <Suspense fallback={<PageFallback />}>
        <PdfReaderPage />
      </Suspense>
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<ShellLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route
          path="/learning"
          element={
            <DocumentsPage
              fixedCategory="Learning"
              title="Learning"
              subtitle="Study guides, tutorials, handbooks, and skill-building PDFs."
            />
          }
        />
        <Route
          path="/academic"
          element={
            <DocumentsPage
              fixedCategory="Academic"
              title="Academic"
              subtitle="Research papers, textbooks, theses, and lecture notes."
            />
          }
        />
        <Route
          path="/casual"
          element={
            <DocumentsPage
              fixedCategory="Casual"
              title="Casual"
              subtitle="Essays, magazines, fiction, and leisure reading."
            />
          }
        />
        <Route path="/bookmarks" element={<BookmarksPage />} />
        <Route path="/recent" element={<RecentlyOpenedPage />} />
        <Route
          path="/recently-added"
          element={
            <DocumentsPage
              title="Recently Added"
              subtitle="Your latest PDF uploads sorted newest first."
              defaultSort="newest"
            />
          }
        />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="/reader/:id" element={<ReaderLayout />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
