import {
  CheckSquare,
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
    <aside className="w-64 h-full flex flex-col bg-[#F7F7F5] dark:bg-neutral-900 border-r border-neutral-200/80 dark:border-neutral-800 select-none">
      {/* Header */}
      <div className="px-3 py-3 flex items-center justify-between border-b border-neutral-200/70 dark:border-neutral-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-7 w-7 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center text-xs font-bold shrink-0">
            {(user.fullName || user.email || "N")[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">
              {user.fullName || "Không gian của tôi"}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {user.isDemo ? "Chế độ Local Demo" : user.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="md:hidden p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
          aria-label="Đóng thanh bên"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pt-3 pb-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trang ghi chú..."
            className="w-full rounded-md bg-white/80 dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700 pl-8 pr-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-400"
          />
        </div>
      </div>

      {/* Primary Nav */}
      <div className="px-2 py-1 space-y-0.5">
        <button
          type="button"
          onClick={() => {
            onSelectTasks();
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-sm transition cursor-pointer ${
            activeView === "tasks"
              ? "bg-neutral-200/80 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-white"
              : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60"
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Công việc (Tasks)
          </span>
          {pendingTaskCount > 0 && (
            <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-neutral-300/70 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-medium">
              {pendingTaskCount}
            </span>
          )}
        </button>
      </div>

      {/* Pages List */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-4">
        {favorites.length > 0 && (
          <div>
            <div className="px-2.5 mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              <Star className="w-3 h-3" />
              Yêu thích
            </div>
            <div className="space-y-0.5">
              {favorites.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    onSelectPage(page.id);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm truncate transition cursor-pointer ${
                    activeView === "page" && activePageId === page.id
                      ? "bg-neutral-200/80 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-white"
                      : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60"
                  }`}
                >
                  <span className="shrink-0">{page.icon || "📄"}</span>
                  <span className="truncate">{page.title || "Trang chưa đặt tên"}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="px-2.5 mb-1 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Trang ghi chú
            </span>
            <button
              type="button"
              onClick={onCreatePage}
              className="p-0.5 rounded hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
              title="Thêm trang mới"
            >
              <Plus className="w-3.5 h-3.5" />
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
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-sm truncate transition cursor-pointer ${
                  activeView === "page" && activePageId === page.id
                    ? "bg-neutral-200/80 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-white"
                    : "text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60"
                }`}
              >
                <span className="shrink-0">{page.icon || "📄"}</span>
                <span className="truncate">{page.title || "Trang chưa đặt tên"}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onCreatePage}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/60 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm trang mới
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-2 border-t border-neutral-200/70 dark:border-neutral-800 flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={onToggleDark}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition cursor-pointer"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          {darkMode ? "Sáng" : "Tối"}
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-neutral-600 dark:text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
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
            className="flex-1 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        </div>
      )}
    </>
  );
}
