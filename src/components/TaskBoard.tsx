import { useState } from "react";
import {
  Calendar,
  Download,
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

const COLUMNS: { key: TaskStatus; label: string; dot: string }[] = [
  { key: "todo", label: "Cần làm", dot: "bg-neutral-400" },
  { key: "in_progress", label: "Đang làm", dot: "bg-[#EA6A2A]" },
  { key: "done", label: "Hoàn thành", dot: "bg-emerald-600" },
];

const PRIORITY_META: Record<TaskPriority, { label: string; cls: string }> = {
  low: {
    label: "Thấp",
    cls: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  },
  medium: {
    label: "Trung bình",
    cls: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  },
  high: {
    label: "Cao",
    cls: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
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

  // KPI Metrics
  const totalCount = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const highOpenCount = tasks.filter(
    (t) => t.priority === "high" && t.status !== "done"
  ).length;
  const completionRate =
    totalCount > 0 ? ((doneCount / totalCount) * 100).toFixed(1) : "0.0";

  function handleExportCsv() {
    const headers = ["Title", "Status", "Priority", "Due Date", "Linked Page", "Description"];
    const rows = filteredTasks.map((t) => [
      t.title,
      t.status,
      t.priority,
      t.due_date || "",
      t.page_id ? pageMap.get(t.page_id)?.title || "" : "",
      t.description.replace(/\n/g, " "),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tasks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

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
    <div className="h-full flex flex-col bg-[#FAFAFA] dark:bg-neutral-950">
      {/* Top Bar */}
      <div className="px-5 sm:px-8 py-4 bg-white dark:bg-neutral-950 border-b border-neutral-200/80 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">
            Bảng công việc
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Theo dõi tiến độ, mức ưu tiên và tài liệu liên kết
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => openNewModal("todo")}
            className="flex items-center gap-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-neutral-900 px-3.5 py-1.5 text-xs font-medium hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
            Tạo công việc
          </button>
        </div>
      </div>

      {/* Main Scroll Area */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-6">
        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Tổng công việc
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
                {totalCount.toLocaleString("en-US")}
              </span>
              <span className="text-[11px] text-neutral-400">
                {pages.length} trang Docs
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-neutral-900 dark:bg-white transition-all"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Đang thực hiện
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
                {inProgressCount.toLocaleString("en-US")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 dark:bg-orange-950/50 px-2 py-0.5 text-[11px] font-medium text-[#EA6A2A]">
                In progress
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#EA6A2A] transition-all"
                style={{
                  width: `${
                    totalCount > 0 ? (inProgressCount / totalCount) * 100 : 0
                  }%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Hoàn thành
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
                {doneCount.toLocaleString("en-US")}
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
                {completionRate}%
              </span>
            </div>
            <p className="mt-2.5 text-[11px] text-neutral-400">
              Tỷ lệ hoàn tất hiện tại
            </p>
          </div>

          <div className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Ưu tiên cao chưa xong
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular-nums text-neutral-900 dark:text-white">
                {highOpenCount.toLocaleString("en-US")}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  highOpenCount > 0
                    ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400"
                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                }`}
              >
                {highOpenCount > 0 ? "Cần chú ý" : "Ổn định"}
              </span>
            </div>
            <p className="mt-2.5 text-[11px] text-neutral-400">
              Việc mức Cao đang mở
            </p>
          </div>
        </div>

        {/* Filters & View Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm công việc..."
                className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-neutral-400 w-48 sm:w-64"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as TaskPriority | "all")
              }
              className="rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs focus:outline-none cursor-pointer"
            >
              <option value="all">Tất cả mức độ</option>
              <option value="high">Ưu tiên cao</option>
              <option value="medium">Ưu tiên trung bình</option>
              <option value="low">Ưu tiên thấp</option>
            </select>
          </div>

          <div className="flex rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              <Kanban className="w-3.5 h-3.5" strokeWidth={1.5} />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              <List className="w-3.5 h-3.5" strokeWidth={1.5} />
              Danh sách
            </button>
          </div>
        </div>

        {/* Board / List */}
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
                  className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 p-3.5"
                >
                  <div className="flex items-center justify-between mb-3 px-0.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                      <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                        {col.label}
                      </span>
                      <span className="text-xs tabular-nums text-neutral-400">
                        {colTasks.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openNewModal(col.key)}
                      className="p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                      title={`Thêm vào ${col.label}`}
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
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
                          className="group rounded-lg bg-[#FAFAFA] dark:bg-neutral-950 border border-neutral-200/80 dark:border-neutral-800 p-3 hover:border-neutral-300 dark:hover:border-neutral-700 transition cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[13px] font-medium leading-snug text-neutral-900 dark:text-neutral-100">
                              {task.title}
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteTask(task.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-rose-600 transition cursor-pointer"
                              title="Xóa"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>

                          {task.description && (
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 mt-3">
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                                PRIORITY_META[task.priority].cls
                              }`}
                            >
                              {PRIORITY_META[task.priority].label}
                            </span>

                            {task.due_date && (
                              <span className="flex items-center gap-1 text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400 bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 px-2 py-0.5 rounded-full">
                                <Calendar className="w-3 h-3" strokeWidth={1.5} />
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
                                className="flex items-center gap-1 text-[11px] text-[#EA6A2A] hover:underline px-1 py-0.5 cursor-pointer"
                              >
                                <FileText className="w-3 h-3" strokeWidth={1.5} />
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
          <div className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAFAFA] dark:bg-neutral-950 text-[11px] uppercase tracking-wider text-neutral-400 border-b border-neutral-200/80 dark:border-neutral-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Công việc</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Ưu tiên</th>
                  <th className="px-4 py-3 font-medium">Hạn chót</th>
                  <th className="px-4 py-3 font-medium">Tài liệu liên kết</th>
                  <th className="px-4 py-3 text-right font-medium">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-neutral-400 text-xs"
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
                        className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 cursor-pointer"
                      >
                        <td className="px-4 py-3 text-[13px] font-medium">
                          {task.title}
                        </td>
                        <td
                          className="px-4 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={task.status}
                            onChange={(e) =>
                              onUpdateTask(task.id, {
                                status: e.target.value as TaskStatus,
                              })
                            }
                            className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-transparent px-2 py-1 text-xs cursor-pointer"
                          >
                            <option value="todo">Cần làm</option>
                            <option value="in_progress">Đang làm</option>
                            <option value="done">Hoàn thành</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                              PRIORITY_META[task.priority].cls
                            }`}
                          >
                            {PRIORITY_META[task.priority].label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums text-neutral-500">
                          {task.due_date || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {linkedPage ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenPage(linkedPage.id);
                              }}
                              className="text-[#EA6A2A] hover:underline cursor-pointer"
                            >
                              {linkedPage.title}
                            </button>
                          ) : (
                            <span className="text-neutral-400">—</span>
                          )}
                        </td>
                        <td
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id)}
                            className="p-1 text-neutral-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">
                {editingTask ? "Chỉnh sửa công việc" : "Tạo công việc mới"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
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
                  placeholder="VD: Hoàn thiện báo cáo tuần"
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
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
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-neutral-500"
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
                    Gắn với tài liệu (Docs)
                  </label>
                  <select
                    value={pageId}
                    onChange={(e) => setPageId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm"
                  >
                    <option value="">Không gắn tài liệu</option>
                    {pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-neutral-900 text-xs font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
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
