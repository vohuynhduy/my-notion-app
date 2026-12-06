import { useEffect, useState } from "react";
import { getUser, handleAuthCallback, logout } from "@netlify/identity";
import { Menu } from "lucide-react";
import { AuthScreen } from "./components/AuthScreen";
import { PageEditor } from "./components/PageEditor";
import { Sidebar } from "./components/Sidebar";
import { TaskBoard } from "./components/TaskBoard";
import { workspaceApi } from "./lib/api";
import type { AppUser, Page, Task, TaskPriority, TaskStatus } from "./types";

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [inviteToken, setInviteToken] = useState<string | null>(null);

  const [pages, setPages] = useState<Page[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<"tasks" | "page">("tasks");
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("notionflow_dark") === "1";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("notionflow_dark", darkMode ? "1" : "0");
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    async function initAuth() {
      try {
        const callbackResult = await handleAuthCallback();
        if (!active) return;
        if (callbackResult?.type === "invite" && callbackResult.token) {
          setInviteToken(callbackResult.token);
          setAuthLoading(false);
          return;
        }
        const current = await getUser();
        if (!active) return;
        if (current) {
          setUser({
            id: current.id,
            email: current.email ?? "",
            fullName:
              typeof current.userMetadata?.full_name === "string"
                ? current.userMetadata.full_name
                : undefined,
          });
        }
      } catch {
        // Ignore on localhost where Netlify Identity is inactive
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setDataError(null);
    const isDemo = Boolean(user.isDemo);

    Promise.all([
      workspaceApi.listPages(isDemo),
      workspaceApi.listTasks(isDemo),
    ])
      .then(([loadedPages, loadedTasks]) => {
        if (!active) return;
        setPages(loadedPages);
        setTasks(loadedTasks);
        if (loadedPages.length > 0 && !activePageId) {
          setActivePageId(loadedPages[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        setDataError(
          err instanceof Error ? err.message : "Không thể tải dữ liệu."
        );
      });

    return () => {
      active = false;
    };
  }, [user]);

  async function handleLogout() {
    if (user && !user.isDemo) {
      await logout().catch(() => {});
    }
    setUser(null);
    setPages([]);
    setTasks([]);
    setActivePageId(null);
  }

  async function handleCreatePage() {
    if (!user) return;
    const created = await workspaceApi.createPage(Boolean(user.isDemo), {
      title: "Trang mới",
      icon: "📄",
      content: "",
    });
    setPages((prev) => [created, ...prev]);
    setActivePageId(created.id);
    setActiveView("page");
  }

  async function handleUpdatePage(
    id: string,
    patch: Partial<Pick<Page, "title" | "icon" | "content" | "is_favorite">>
  ) {
    if (!user) return;
    const updated = await workspaceApi.updatePage(Boolean(user.isDemo), id, patch);
    setPages((prev) => prev.map((p) => (p.id === id ? updated : p)));
  }

  async function handleDeletePage(id: string) {
    if (!user) return;
    await workspaceApi.deletePage(Boolean(user.isDemo), id);
    const remaining = pages.filter((p) => p.id !== id);
    setPages(remaining);
    setTasks((prev) =>
      prev.map((t) => (t.page_id === id ? { ...t, page_id: null } : t))
    );
    if (activePageId === id) {
      if (remaining.length > 0) {
        setActivePageId(remaining[0].id);
      } else {
        setActivePageId(null);
        setActiveView("tasks");
      }
    }
  }

  async function handleCreateTask(payload: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    due_date?: string | null;
    page_id?: string | null;
  }) {
    if (!user) return;
    const created = await workspaceApi.createTask(Boolean(user.isDemo), payload);
    setTasks((prev) => [created, ...prev]);
  }

  async function handleUpdateTask(
    id: string,
    payload: Partial<
      Pick<Task, "title" | "description" | "status" | "priority" | "due_date" | "page_id">
    >
  ) {
    if (!user) return;
    const updated = await workspaceApi.updateTask(
      Boolean(user.isDemo),
      id,
      payload
    );
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }

  async function handleDeleteTask(id: string) {
    if (!user) return;
    await workspaceApi.deleteTask(Boolean(user.isDemo), id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-neutral-500">
        Đang tải không gian làm việc...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        inviteToken={inviteToken}
        onAuthSuccess={(u) => {
          setInviteToken(null);
          setUser(u);
        }}
        onEnterDemo={() =>
          setUser({
            id: "demo-user",
            email: "demo@local.dev",
            fullName: "Người dùng thử",
            isDemo: true,
          })
        }
      />
    );
  }

  const activePage = pages.find((p) => p.id === activePageId) || null;
  const pendingTaskCount = tasks.filter((t) => t.status !== "done").length;

  return (
    <div className="h-screen flex overflow-hidden bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
      <Sidebar
        user={user}
        pages={pages}
        activeView={activeView}
        activePageId={activePageId}
        pendingTaskCount={pendingTaskCount}
        darkMode={darkMode}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectTasks={() => setActiveView("tasks")}
        onSelectPage={(id) => {
          setActivePageId(id);
          setActiveView("page");
        }}
        onCreatePage={handleCreatePage}
        onToggleDark={() => setDarkMode((d) => !d)}
        onLogout={handleLogout}
      />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden px-4 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold text-sm truncate">
            {activeView === "tasks"
              ? "Công việc (Tasks)"
              : activePage?.title || "NotionFlow"}
          </span>
        </div>

        {dataError && (
          <div className="px-4 py-2 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs border-b border-red-200 dark:border-red-900">
            Lỗi đồng bộ dữ liệu: {dataError}
          </div>
        )}

        <div className="flex-1 overflow-hidden">
          {activeView === "tasks" ? (
            <TaskBoard
              tasks={tasks}
              pages={pages}
              onCreateTask={handleCreateTask}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onOpenPage={(id) => {
                setActivePageId(id);
                setActiveView("page");
              }}
            />
          ) : activePage ? (
            <PageEditor
              page={activePage}
              linkedTasks={tasks.filter((t) => t.page_id === activePage.id)}
              onUpdate={handleUpdatePage}
              onDelete={handleDeletePage}
              onQuickAddTask={(title, pageId) =>
                handleCreateTask({ title, page_id: pageId, status: "todo" })
              }
              onToggleTaskDone={(task) =>
                handleUpdateTask(task.id, {
                  status: task.status === "done" ? "todo" : "done",
                })
              }
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-neutral-400">
              <p className="text-sm">Chưa có trang ghi chú nào.</p>
              <button
                type="button"
                onClick={handleCreatePage}
                className="rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-2 text-sm font-medium cursor-pointer"
              >
                Tạo trang đầu tiên
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
