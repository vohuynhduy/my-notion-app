import type { Page, Task, TaskPriority, TaskStatus } from "../types";

const LOCAL_PAGES_KEY = "notionflow_demo_pages_v1";
const LOCAL_TASKS_KEY = "notionflow_demo_tasks_v1";

function nowIso() {
  return new Date().toISOString();
}

function seedDemoData(): { pages: Page[]; tasks: Task[] } {
  const now = nowIso();
  const welcomeId = "demo-page-welcome";
  const projectId = "demo-page-project";

  const pages: Page[] = [
    {
      id: welcomeId,
      title: "Chào mừng đến với NotionFlow",
      icon: "✨",
      is_favorite: true,
      created_at: now,
      updated_at: now,
      content: `# Không gian làm việc của bạn

Đây là nơi kết hợp giữa **Ghi chú (Docs)** và **Quản lý công việc (Tasks)** trong cùng một ứng dụng.

## Bắt đầu nhanh
- [x] Khởi tạo ứng dụng React + Vite + Netlify
- [ ] Tạo trang ghi chú mới ở thanh bên trái
- [ ] Chuyển sang mục **Công việc** để thử bảng Kanban
- [ ] Deploy lên Netlify để bật đăng nhập & Database Postgres thật

> Mẹo: Bạn có thể bấm nút **Xem trước** ở góc trên để tick trực tiếp vào các ô checklist!`,
    },
    {
      id: projectId,
      title: "Kế hoạch tuần này",
      icon: "🚀",
      is_favorite: false,
      created_at: now,
      updated_at: now,
      content: `# Mục tiêu tuần

## Ưu tiên cao
- [ ] Hoàn thiện giao diện quản lý công việc
- [ ] Kết nối GitHub repo với Netlify
- [ ] Bật Netlify Identity trong Dashboard

## Ghi chú họp
- Giữ giao diện gọn gàng, tập trung vào tốc độ ghi chú.
- Mỗi công việc có thể gắn với một trang tài liệu cụ thể.`,
    },
  ];

  const tasks: Task[] = [
    {
      id: "demo-task-1",
      page_id: projectId,
      title: "Kết nối GitHub với Netlify để deploy",
      description: "Import repo my-notion-app vào Netlify và bấm Deploy site.",
      status: "in_progress",
      priority: "high",
      due_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      created_at: now,
      updated_at: now,
    },
    {
      id: "demo-task-2",
      page_id: projectId,
      title: "Bật Netlify Identity trong bảng điều khiển",
      description: "Vào Project > Identity > Enable Identity để kích hoạt đăng ký/đăng nhập.",
      status: "todo",
      priority: "high",
      due_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      created_at: now,
      updated_at: now,
    },
    {
      id: "demo-task-3",
      page_id: welcomeId,
      title: "Viết ghi chú đầu tiên của bạn",
      description: "Thử thêm tiêu đề, checklist và gắn biểu tượng cảm xúc cho trang.",
      status: "done",
      priority: "low",
      due_date: null,
      created_at: now,
      updated_at: now,
    },
  ];

  return { pages, tasks };
}

function readLocalPages(): Page[] {
  const raw = localStorage.getItem(LOCAL_PAGES_KEY);
  if (!raw) {
    const seeded = seedDemoData();
    localStorage.setItem(LOCAL_PAGES_KEY, JSON.stringify(seeded.pages));
    localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(seeded.tasks));
    return seeded.pages;
  }
  return JSON.parse(raw) as Page[];
}

function readLocalTasks(): Task[] {
  const raw = localStorage.getItem(LOCAL_TASKS_KEY);
  if (!raw) {
    const seeded = seedDemoData();
    localStorage.setItem(LOCAL_PAGES_KEY, JSON.stringify(seeded.pages));
    localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(seeded.tasks));
    return seeded.tasks;
  }
  return JSON.parse(raw) as Task[];
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const workspaceApi = {
  async listPages(isDemo: boolean): Promise<Page[]> {
    if (isDemo) return readLocalPages();
    const data = await apiJson<{ pages: Page[] }>("/api/pages");
    return data.pages;
  },

  async createPage(
    isDemo: boolean,
    payload: { title?: string; icon?: string; content?: string }
  ): Promise<Page> {
    if (isDemo) {
      const pages = readLocalPages();
      const now = nowIso();
      const page: Page = {
        id: crypto.randomUUID(),
        title: payload.title || "Trang chưa đặt tên",
        icon: payload.icon || "📄",
        content: payload.content || "",
        is_favorite: false,
        created_at: now,
        updated_at: now,
      };
      const next = [page, ...pages];
      localStorage.setItem(LOCAL_PAGES_KEY, JSON.stringify(next));
      return page;
    }
    const data = await apiJson<{ page: Page }>("/api/pages", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return data.page;
  },

  async updatePage(
    isDemo: boolean,
    id: string,
    payload: Partial<Pick<Page, "title" | "icon" | "content" | "is_favorite">>
  ): Promise<Page> {
    if (isDemo) {
      const pages = readLocalPages();
      let updated: Page | undefined;
      const next = pages.map((p) => {
        if (p.id !== id) return p;
        updated = { ...p, ...payload, updated_at: nowIso() };
        return updated;
      });
      localStorage.setItem(LOCAL_PAGES_KEY, JSON.stringify(next));
      if (!updated) throw new Error("Page not found");
      return updated;
    }
    const data = await apiJson<{ page: Page }>(`/api/pages/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return data.page;
  },

  async deletePage(isDemo: boolean, id: string): Promise<void> {
    if (isDemo) {
      const pages = readLocalPages().filter((p) => p.id !== id);
      localStorage.setItem(LOCAL_PAGES_KEY, JSON.stringify(pages));
      const tasks = readLocalTasks().map((t) =>
        t.page_id === id ? { ...t, page_id: null } : t
      );
      localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(tasks));
      return;
    }
    await apiJson<{ ok: boolean }>(`/api/pages/${id}`, { method: "DELETE" });
  },

  async listTasks(isDemo: boolean): Promise<Task[]> {
    if (isDemo) return readLocalTasks();
    const data = await apiJson<{ tasks: Task[] }>("/api/tasks");
    return data.tasks;
  },

  async createTask(
    isDemo: boolean,
    payload: {
      title: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      due_date?: string | null;
      page_id?: string | null;
    }
  ): Promise<Task> {
    if (isDemo) {
      const tasks = readLocalTasks();
      const now = nowIso();
      const task: Task = {
        id: crypto.randomUUID(),
        page_id: payload.page_id ?? null,
        title: payload.title,
        description: payload.description ?? "",
        status: payload.status ?? "todo",
        priority: payload.priority ?? "medium",
        due_date: payload.due_date ?? null,
        created_at: now,
        updated_at: now,
      };
      const next = [task, ...tasks];
      localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(next));
      return task;
    }
    const data = await apiJson<{ task: Task }>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return data.task;
  },

  async updateTask(
    isDemo: boolean,
    id: string,
    payload: Partial<
      Pick<Task, "title" | "description" | "status" | "priority" | "due_date" | "page_id">
    >
  ): Promise<Task> {
    if (isDemo) {
      const tasks = readLocalTasks();
      let updated: Task | undefined;
      const next = tasks.map((t) => {
        if (t.id !== id) return t;
        updated = { ...t, ...payload, updated_at: nowIso() };
        return updated;
      });
      localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(next));
      if (!updated) throw new Error("Task not found");
      return updated;
    }
    const data = await apiJson<{ task: Task }>(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return data.task;
  },

  async deleteTask(isDemo: boolean, id: string): Promise<void> {
    if (isDemo) {
      const tasks = readLocalTasks().filter((t) => t.id !== id);
      localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(tasks));
      return;
    }
    await apiJson<{ ok: boolean }>(`/api/tasks/${id}`, { method: "DELETE" });
  },
};
