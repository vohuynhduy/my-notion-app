import { useState } from "react";
import {
  Calendar,
  FileText,
  Kanban,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { Page, Task, TaskPriority, TaskStatus } from "../types";

interface TaskBoardProps {
  tasks: Task[];
  pages: Page[];
  onCreateTask: (payload: {
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    due_date?: string | null;
    page_id?: string | null;
  }) => Promise<void>;
  onUpdateTask: (
    id: string,
    payload: Partial<
      Pick<Task, "title" | "description" | "status" | "priority" | "due_date" | "page_id">
    >
  ) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onOpenPage: (pageId: string) => void;
}

const COLUMNS: { key: TaskStatus; label: string; badge: string }[] = [
  {
    key: "todo",
    label: "Cần làm",
    badge: "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  },
  {
    key: "in_progress",
    label: "Đang làm",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  },
  {
    key: "done",
    label: "Hoàn thành",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  },
];

const PRIORITY_META: Record<TaskPriority, { label: string; cls: string }> = {
  low: {
    label: "Thấp",
    cls: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  },
  medium: {
    label: "Trung bình",
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
  },
  high: {
    label: "Cao",
    cls: "bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300",
  },
};

export function TaskBoard({
  tasks,
  pages,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onOpenPage,
}: TaskBoardProps) {
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Modal form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [pageId, setPageId] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const pageMap = new Map(pages.map((p) => [p.id, p]));

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !search.trim() ||
      t.title.toLowerCase().includes(search.trim().toLowerCase()) ||
      t.description.toLowerCase().includes(search.trim().toLowerCase());
    const matchesPriority =
      priorityFilter === "all" || t.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  function openNewModal(defaultStatus: TaskStatus = "todo") {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setStatus(defaultStatus);
    setPriority("medium");
    setDueDate("");
    setPageId("");
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setDueDate(task.due_date || "");
    setPageId(task.page_id || "");
    setModalOpen(true);
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        due_date: dueDate || null,
        page_id: pageId || null,
      };
      if (editingTask) {
        await onUpdateTask(editingTask.id, payload);
      } else {
        await onCreateTask(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-5 sm:px-8 py-5 border-b border-neutral-200/80 dark:border-neutral-800">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Quản lý công việc</h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Theo dõi tiến độ theo bảng Kanban hoặc danh sách
            </p>
          </div>

          <button
            type="button"
            onClick={() => openNewModal("todo")}
            className="flex items-center gap-1.5 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-3.5 py-2 text-sm font-medium hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo công việc
          </button>
        </div>

        {/* Filters & View Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm công việc..."
                className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-400 w-48 sm:w-60"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as TaskPriority | "all")
              }
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs focus:outline-none cursor-pointer"
            >
              <option value="all">Tất cả mức độ</option>
              <option value="high">Ưu tiên cao</option>
              <option value="medium">Ưu tiên trung bình</option>
              <option value="low">Ưu tiên thấp</option>
            </select>
          </div>

          <div className="flex rounded-lg bg-neutral-100 dark:bg-neutral-800 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-2xs"
                  : "text-neutral-500"
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-2xs"
                  : "text-neutral-500"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Danh sách
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8">
        {viewMode === "kanban" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {COLUMNS.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.key);
              return (
                <div
                  key={col.key}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const taskId = e.dataTransfer.getData("text/plain");
                    if (taskId) onUpdateTask(taskId, { status: col.key });
                  }}
                  className="rounded-xl bg-neutral-50/90 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800 p-3"
                >
                  <div className="flex items-center justify-between mb-3 px-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-md ${col.badge}`}
                      >
                        {col.label}
                      </span>
                      <span className="text-xs text-neutral-400">
                        {colTasks.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openNewModal(col.key)}
                      className="p-1 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-800 dark:hover:text-white cursor-pointer"
                      title={`Thêm vào ${col.label}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5 min-h-[120px]">
                    {colTasks.map((task) => {
                      const linkedPage = task.page_id
                        ? pageMap.get(task.page_id)
                        : undefined;
                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) =>
                            e.dataTransfer.setData("text/plain", task.id)
                          }
                          onClick={() => openEditModal(task)}
                          className="group rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-3 shadow-2xs hover:border-neutral-300 dark:hover:border-neutral-700 transition cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium leading-snug">
                              {task.title}
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteTask(task.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-red-500 transition cursor-pointer"
                              title="Xóa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {task.description && (
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 mt-3">
                            <span
                              className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
                                PRIORITY_META[task.priority].cls
                              }`}
                            >
                              {PRIORITY_META[task.priority].label}
                            </span>

                            {task.due_date && (
                              <span className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
                                <Calendar className="w-3 h-3" />
                                {task.due_date}
                              </span>
                            )}

                            {linkedPage && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenPage(linkedPage.id);
                                }}
                                className="flex items-center gap-1 text-[11px] text-blue-600 dark:text-blue-400 hover:underline px-1 py-0.5 cursor-pointer"
                              >
                                <FileText className="w-3 h-3" />
                                <span className="truncate max-w-[120px]">
                                  {linkedPage.title}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-500 border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Công việc</th>
                  <th className="px-4 py-2.5 font-medium">Trạng thái</th>
                  <th className="px-4 py-2.5 font-medium">Ưu tiên</th>
                  <th className="px-4 py-2.5 font-medium">Hạn chót</th>
                  <th className="px-4 py-2.5 font-medium">Trang liên kết</th>
                  <th className="px-4 py-2.5 text-right font-medium">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-neutral-400 text-xs"
                    >
                      Chưa có công việc nào khớp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const linkedPage = task.page_id
                      ? pageMap.get(task.page_id)
                      : undefined;
                    return (
                      <tr
                        key={task.id}
                        onClick={() => openEditModal(task)}
                        className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50 cursor-pointer"
                      >
                        <td className="px-4 py-2.5 font-medium">{task.title}</td>
                        <td
                          className="px-4 py-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={task.status}
                            onChange={(e) =>
                              onUpdateTask(task.id, {
                                status: e.target.value as TaskStatus,
                              })
                            }
                            className="rounded border border-neutral-200 dark:border-neutral-700 bg-transparent px-2 py-1 text-xs cursor-pointer"
                          >
                            <option value="todo">Cần làm</option>
                            <option value="in_progress">Đang làm</option>
                            <option value="done">Hoàn thành</option>
                          </select>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`text-xs px-2 py-0.5 rounded font-medium ${
                              PRIORITY_META[task.priority].cls
                            }`}
                          >
                            {PRIORITY_META[task.priority].label}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-neutral-500">
                          {task.due_date || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          {linkedPage ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenPage(linkedPage.id);
                              }}
                              className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              {linkedPage.icon} {linkedPage.title}
                            </button>
                          ) : (
                            <span className="text-neutral-400">—</span>
                          )}
                        </td>
                        <td
                          className="px-4 py-2.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {editingTask ? "Chỉnh sửa công việc" : "Tạo công việc mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600 dark:text-neutral-300">
                  Tên công việc *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Thiết kế giao diện trang chủ"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 text-neutral-600 dark:text-neutral-300">
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ghi chú thêm về đầu việc..."
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-neutral-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1 text-neutral-600 dark:text-neutral-300">
                    Trạng thái
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
                  >
                    <option value="todo">Cần làm</option>
                    <option value="in_progress">Đang làm</option>
                    <option value="done">Hoàn thành</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1 text-neutral-600 dark:text-neutral-300">
                    Mức ưu tiên
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
                  >
                    <option value="low">Thấp</option>
                    <option value="medium">Trung bình</option>
                    <option value="high">Cao</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1 text-neutral-600 dark:text-neutral-300">
                    Hạn chót
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1 text-neutral-600 dark:text-neutral-300">
                    Gắn với trang Docs
                  </label>
                  <select
                    value={pageId}
                    onChange={(e) => setPageId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
                  >
                    <option value="">Không gắn trang</option>
                    {pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.icon} {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Đang lưu..." : editingTask ? "Lưu thay đổi" : "Tạo công việc"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
