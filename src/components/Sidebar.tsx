import {
  CheckSquare,
  FileText,
  LogOut,
  Moon,
  Plus,
  Search,
  Star,
  Sun,
  X,
} from "lucide-react";
import { useState } from "react";
import type { AppUser, Page } from "../types";

interface SidebarProps {
  user: AppUser;
  pages: Page[];
  activeView: "tasks" | "page";
  activePageId: string | null;
  pendingTaskCount: number;
  darkMode: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTasks: () => void;
  onSelectPage: (id: string) => void;
  onCreatePage: () => void;
  onToggleDark: () => void;
  onLogout: () => void;
}

const DOT_COLORS = [
  "bg-[#EA6A2A]",
  "bg-neutral-900 dark:bg-neutral-200",
  "bg-emerald-600",
  "bg-indigo-500",
  "bg-amber-500",
];

export function Sidebar({
  user,
  pages,
  activeView,
  activePageId,
  pendingTaskCount,
  darkMode,
  mobileOpen,
  onCloseMobile,
  onSelectTasks,
  onSelectPage,
  onCreatePage,
  onToggleDark,
  onLogout,
}: SidebarProps) {
  const [query, setQuery] = useState("");

  const filteredPages = pages.filter((p) =>
    p.title.toLowerCase().includes(query.trim().toLowerCase())
  );
  const favorites = filteredPages.filter((p) => p.is_favorite);
  const regularPages = filteredPages.filter((p) => !p.is_favorite);

  const sidebarContent = (
    <aside className="w-64 h-full flex flex-col bg-[#FBFBFA] dark:bg-neutral-900 border-r border-neutral-200/80 dark:border-neutral-800 select-none">
      {/* Brand Header */}
      <div className="px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-6 w-6 rounded-md bg-[#EA6A2A] text-white flex items-center justify-center text-xs font-bold">
            N
          </div>
          <span className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
            NotionFlow
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
          aria-label="Đóng thanh bên"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Workspace Card */}
      <div className="px-3 pb-3">
        <div className="flex items-center gap-2.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-2.5 py-2">
          <div className="h-7 w-7 rounded-md bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center text-xs font-semibold shrink-0">
            {(user.fullName || user.email || "N")[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate text-neutral-900 dark:text-white">
              {user.fullName || "Workspace cá nhân"}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-neutral-400 truncate">
              {user.isDemo ? "LOCAL PREVIEW" : "NETLIFY CLOUD"}
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 pb-2.5">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trang..."
            className="w-full rounded-lg bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 pl-8 pr-2.5 py-1.5 text-xs focus:outline-none focus:border-neutral-400 transition"
          />
        </div>
      </div>

      {/* Primary Nav */}
      <div className="px-2.5 py-1 space-y-0.5">
        <button
          type="button"
          onClick={() => {
            onSelectTasks();
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition cursor-pointer ${
            activeView === "tasks"
              ? "bg-neutral-200/70 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-white"
              : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60"
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4" strokeWidth={1.5} />
            Bảng công việc
          </span>
          {pendingTaskCount > 0 && (
            <span className="text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400 font-medium">
              {pendingTaskCount}
            </span>
          )}
        </button>
      </div>

      {/* Pages List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {favorites.length > 0 && (
          <div>
            <div className="px-2.5 mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-neutral-400">
              <Star className="w-3 h-3" strokeWidth={1.5} />
              Ghim yêu thích
            </div>
            <div className="space-y-0.5">
              {favorites.map((page, idx) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    onSelectPage(page.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] truncate transition cursor-pointer ${
                    activeView === "page" && activePageId === page.id
                      ? "bg-neutral-200/70 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-white"
                      : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      DOT_COLORS[idx % DOT_COLORS.length]
                    }`}
                  />
                  <span className="truncate">
                    {page.title || "Trang chưa đặt tên"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="px-2.5 mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-neutral-400">
              Tài liệu (Docs)
            </span>
            <button
              type="button"
              onClick={onCreatePage}
              className="p-0.5 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
              title="Thêm trang mới"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <div className="space-y-0.5">
            {regularPages.map((page) => (
              <button
                key={page.id}
                type="button"
                onClick={() => {
                  onSelectPage(page.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] truncate transition cursor-pointer ${
                  activeView === "page" && activePageId === page.id
                    ? "bg-neutral-200/70 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-white"
                    : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60"
                }`}
              >
                <FileText
                  className="w-3.5 h-3.5 shrink-0 text-neutral-400"
                  strokeWidth={1.5}
                />
                <span className="truncate">
                  {page.title || "Trang chưa đặt tên"}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={onCreatePage}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              Thêm trang mới
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-2.5 border-t border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={onToggleDark}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
        >
          {darkMode ? (
            <Sun className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <Moon className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
          {darkMode ? "Sáng" : "Tối"}
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-neutral-600 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
          Đăng xuất
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden md:block h-full shrink-0">{sidebarContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div className="relative z-10 h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        </div>
      )}
    </>
  );
}
