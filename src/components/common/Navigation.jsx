import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Library,
  BookOpen,
  GraduationCap,
  Coffee,
  Bookmark,
  Clock,
  Sparkles,
  NotebookPen,
  Settings,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { useApp } from "../../context/appContextValue.js";

const NAV_SECTIONS = [
  {
    title: "Library",
    items: [
      { label: "Overview", to: "/dashboard", icon: LayoutDashboard },
      { label: "All Documents", to: "/documents", icon: Library },
    ],
  },
  {
    title: "Collections",
    items: [
      { label: "Learning", to: "/learning", icon: BookOpen },
      { label: "Academic", to: "/academic", icon: GraduationCap },
      { label: "Casual", to: "/casual", icon: Coffee },
    ],
  },
  {
    title: "Workspace",
    items: [
      { label: "Bookmarks", to: "/bookmarks", icon: Bookmark },
      { label: "Recently Opened", to: "/recent", icon: Clock },
      { label: "Recently Added", to: "/recently-added", icon: Sparkles },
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
  const { openUploadModal, isOnline } = useApp();

  return (
    <div className="flex h-full flex-col bg-[#f5f2eb] text-[#26241f] dark:bg-[#1a1816] dark:text-[#efeae2]">
      {/* Brand Header */}
      <div
        className={`flex items-center border-b border-[#eae6dd] px-4 py-5 dark:border-[#2d2a25] ${
          collapsed ? "justify-center px-2" : "justify-between"
        }`}
      >
        {!collapsed && (
          <NavLink
            to="/dashboard"
            onClick={onNavigate}
            className="flex items-baseline gap-1 font-serif text-2xl font-semibold tracking-tight text-[#26241f] dark:text-[#efeae2]"
          >
            Archive<span className="text-[#a65e3b] dark:text-[#c8764f]">.</span>
          </NavLink>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[#68645c] transition hover:bg-[#eae6dd] dark:text-[#b5afa4] dark:hover:bg-[#292622]"
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-1.5 text-[#68645c] transition hover:bg-[#eae6dd] lg:inline-flex dark:text-[#b5afa4] dark:hover:bg-[#292622]"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
        )}
      </div>

      {/* Prominent Add PDF Button */}
      <div className={`px-3 pt-4 ${collapsed ? "flex justify-center" : ""}`}>
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openUploadModal();
          }}
          title="Add PDF"
          className={`flex items-center justify-center gap-2 rounded-xl bg-[#a65e3b] text-sm font-medium text-white shadow-sm transition hover:bg-[#8d4d2f] active:scale-[0.99] dark:bg-[#c8764f] dark:hover:bg-[#b56640] ${
            collapsed ? "h-10 w-10 p-0" : "w-full px-4 py-2.5"
          }`}
        >
          <Plus size={18} />
          {!collapsed && <span>Add PDF</span>}
        </button>
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Main navigation"
        className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4"
      >
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#938e84]">
                {section.title}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center rounded-xl text-[13.5px] transition-colors ${
                        collapsed
                          ? "justify-center p-2.5"
                          : "gap-3 px-3 py-2.5"
                      } ${
                        isActive
                          ? "bg-[#e9e3d7] font-semibold text-[#26241f] dark:bg-[#2a2621] dark:text-[#efeae2]"
                          : "font-medium text-[#68645c] hover:bg-[#ede9df] hover:text-[#26241f] dark:text-[#b5afa4] dark:hover:bg-[#24211d] dark:hover:text-[#efeae2]"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          size={18}
                          className={
                            isActive
                              ? "shrink-0 text-[#a65e3b] dark:text-[#c8764f]"
                              : "shrink-0 text-[#868177] group-hover:text-[#26241f] dark:text-[#8e887c] dark:group-hover:text-[#efeae2]"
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

      {/* Footer */}
      <div className="border-t border-[#eae6dd] px-4 py-3.5 dark:border-[#2d2a25]">
        {collapsed ? (
          <div className="flex justify-center" title={isOnline ? "Online" : "Offline"}>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isOnline ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[#26241f] dark:text-[#efeae2]">
                Local Reading Room
              </p>
              <p className="mt-0.5 text-[11px] text-[#938e84]">
                Stored on device
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                isOnline
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOnline ? "bg-emerald-500" : "bg-amber-500"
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
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#eae6dd] transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen dark:border-[#2d2a25] ${
          collapsed ? "w-[74px]" : "w-64"
        }`}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
        />
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[84vw] border-r border-[#eae6dd] shadow-2xl dark:border-[#2d2a25]">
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
