import { NavLink } from "react-router-dom";
import {
  LayoutGrid,
  Library,
  BookOpen,
  GraduationCap,
  Coffee,
  Bookmark,
  Clock,
  CalendarPlus,
  NotebookPen,
  Settings,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Download,
} from "lucide-react";
import { useApp } from "../../context/appContextValue.js";

const NAV_SECTIONS = [
  {
    title: "Library",
    items: [
      { label: "Overview", to: "/dashboard", icon: LayoutGrid },
      { label: "All Documents", to: "/documents", icon: Library },
    ],
  },
  {
    title: "Categories",
    items: [
      { label: "Learning", to: "/learning", icon: BookOpen },
      { label: "Academic", to: "/academic", icon: GraduationCap },
      { label: "Casual", to: "/casual", icon: Coffee },
    ],
  },
  {
    title: "Activity & Tools",
    items: [
      { label: "Bookmarks", to: "/bookmarks", icon: Bookmark },
      { label: "Recently Opened", to: "/recent", icon: Clock },
      { label: "Recently Added", to: "/recently-added", icon: CalendarPlus },
      { label: "Notes", to: "/notes", icon: NotebookPen },
      { label: "Settings", to: "/settings", icon: Settings },
    ],
  },
];

function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  isMobile = false,
  onCloseMobile,
}) {
  const { openUploadModal, isOnline, canInstall, isInstalled, promptInstall } =
    useApp();

  return (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] text-[var(--text-primary)]">
      {/* Header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-[var(--border-default)] ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        {!collapsed && (
          <button
            type="button"
            onClick={() => {
              window.location.href = "/dashboard";
            }}
            className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]"
            title="Go to dashboard"
          >
            Archive
          </button>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            aria-label="Close navigation menu"
          >
            <X size={17} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] lg:inline-flex"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} />
            ) : (
              <PanelLeftClose size={16} />
            )}
          </button>
        )}
      </div>

      {/* Primary Action */}
      <div className={`px-3 pt-4 ${collapsed ? "flex justify-center" : ""}`}>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openUploadModal();
          }}
          title="Add PDF"
          aria-label="Add PDF"
          className={`btn-primary ${
            collapsed ? "h-9 w-9 px-0" : "w-full"
          }`}
        >
          <Plus size={16} strokeWidth={2} />
          {!collapsed && <span>Add PDF</span>}
        </button>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Main navigation"
        className="mt-6 flex-1 space-y-6 overflow-y-auto px-3 pb-4"
      >
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p className="mb-2 px-2 text-[10px] font-medium tracking-[0.08em] text-[var(--text-muted)] uppercase">
                {section.title}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center rounded-md text-[13px] ${
                        collapsed
                          ? "h-8 justify-center px-0"
                          : "h-8 gap-2.5 px-2"
                      } ${
                        isActive
                          ? "bg-[var(--bg-subtle)] font-medium text-[var(--text-primary)]"
                          : "font-normal text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          size={15}
                          strokeWidth={1.75}
                          className={
                            isActive
                              ? "shrink-0 text-[var(--text-primary)]"
                              : "shrink-0 text-[var(--text-muted)]"
                          }
                        />
                        {!collapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Status & Optional Install */}
      <div className="space-y-2 border-t border-[var(--border-default)] px-3 py-3">
        {canInstall && !isInstalled && (
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              promptInstall();
            }}
            title="Install Archive as an app"
            aria-label="Install Archive"
            className={`btn-secondary h-8 text-xs ${
              collapsed ? "w-full px-0" : "w-full"
            }`}
          >
            <Download size={14} />
            {!collapsed && <span>Install app</span>}
          </button>
        )}

        {collapsed ? (
          <div
            className="flex justify-center py-0.5"
            title={isOnline ? "Online" : "Offline"}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isOnline ? "bg-[var(--success)]" : "bg-[var(--warning)]"
              }`}
            />
          </div>
        ) : (
          <div className="flex items-center justify-between px-1 text-[11px]">
            <span className="text-[var(--text-muted)]">Stored locally</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOnline ? "bg-[var(--success)]" : "bg-[var(--warning)]"
                }`}
              />
              {isOnline ? "Online" : "Offline"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Navigation({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-[var(--border-default)] transition-[width] duration-150 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-68 max-w-[82vw] border-r border-[var(--border-default)] bg-[var(--bg-sidebar)]">
            <SidebarContent
              isMobile
              onCloseMobile={onCloseMobile}
              onNavigate={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  );
}
