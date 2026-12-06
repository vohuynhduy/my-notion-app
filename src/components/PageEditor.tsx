import { useEffect, useRef, useState } from "react";
import {
  CheckSquare,
  Code,
  Eye,
  Heading1,
  Heading2,
  List,
  Pencil,
  Plus,
  Quote,
  Star,
  Trash2,
} from "lucide-react";
import type { Page, Task } from "../types";

const EMOJIS = ["📄", "📝", "✨", "🚀", "📌", "💡", "🎯", "📅", "📚", "🧠", "✅", "🔥"];

interface PageEditorProps {
  page: Page;
  linkedTasks: Task[];
  onUpdate: (
    id: string,
    patch: Partial<Pick<Page, "title" | "icon" | "content" | "is_favorite">>
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onQuickAddTask: (title: string, pageId: string) => Promise<void>;
  onToggleTaskDone: (task: Task) => Promise<void>;
}

export function PageEditor({
  page,
  linkedTasks,
  onUpdate,
  onDelete,
  onQuickAddTask,
  onToggleTaskDone,
}: PageEditorProps) {
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);
  const [preview, setPreview] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setTitle(page.title);
    setContent(page.content);
    setSaveState("saved");
  }, [page.id]);

  function scheduleSave(nextTitle: string, nextContent: string) {
    setSaveState("saving");
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      try {
        await onUpdate(page.id, { title: nextTitle, content: nextContent });
      } finally {
        setSaveState("saved");
      }
    }, 500);
  }

  function insertSnippet(prefix: string) {
    setPreview(false);
    const el = textareaRef.current;
    if (!el) {
      const next = content ? `${content}\n${prefix}` : prefix;
      setContent(next);
      scheduleSave(title, next);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end);
    const before = content.slice(0, start);
    const after = content.slice(end);
    const needsNewline = before.length > 0 && !before.endsWith("\n");
    const insertion = `${needsNewline ? "\n" : ""}${prefix}${selected}`;
    const next = before + insertion + after;
    setContent(next);
    scheduleSave(title, next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + insertion.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function toggleChecklistLine(lineIndex: number) {
    const lines = content.split("\n");
    const line = lines[lineIndex];
    if (line.startsWith("- [ ] ")) {
      lines[lineIndex] = line.replace("- [ ] ", "- [x] ");
    } else if (line.startsWith("- [x] ")) {
      lines[lineIndex] = line.replace("- [x] ", "- [ ] ");
    }
    const next = lines.join("\n");
    setContent(next);
    scheduleSave(title, next);
  }

  async function handleQuickTaskSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    setNewTaskTitle("");
    await onQuickAddTask(trimmed, page.id);
  }

  function renderMarkdownPreview(text: string) {
    if (!text.trim()) {
      return (
        <p className="text-neutral-400 italic text-sm">
          Trang này chưa có nội dung. Chuyển sang chế độ Chỉnh sửa để bắt đầu viết...
        </p>
      );
    }
    return text.split("\n").map((line, idx) => {
      if (line.startsWith("# ")) {
        return (
          <h1 key={idx} className="text-2xl font-bold mt-4 mb-2 tracking-tight">
            {line.slice(2)}
          </h1>
        );
      }
      if (line.startsWith("## ")) {
        return (
          <h2 key={idx} className="text-lg font-semibold mt-4 mb-1.5">
            {line.slice(3)}
          </h2>
        );
      }
      if (line.startsWith("- [ ] ") || line.startsWith("- [x] ")) {
        const checked = line.startsWith("- [x] ");
        return (
          <label
            key={idx}
            className="flex items-start gap-2.5 py-1 cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggleChecklistLine(idx)}
              className="mt-1 h-4 w-4 rounded border-neutral-300 accent-neutral-900 dark:accent-white cursor-pointer"
            />
            <span
              className={
                checked
                  ? "line-through text-neutral-400 dark:text-neutral-500"
                  : ""
              }
            >
              {line.slice(6)}
            </span>
          </label>
        );
      }
      if (line.startsWith("- ")) {
        return (
          <li key={idx} className="ml-5 list-disc py-0.5">
            {line.slice(2)}
          </li>
        );
      }
      if (line.startsWith("> ")) {
        return (
          <blockquote
            key={idx}
            className="border-l-3 border-neutral-300 dark:border-neutral-600 pl-3.5 py-1 my-2 text-neutral-600 dark:text-neutral-300 bg-neutral-50 dark:bg-neutral-900/60 rounded-r"
          >
            {line.slice(2)}
          </blockquote>
        );
      }
      if (!line.trim()) {
        return <div key={idx} className="h-3" />;
      }
      return (
        <p key={idx} className="leading-relaxed py-0.5">
          {line}
        </p>
      );
    });
  }

  return (
    <div className="h-full flex flex-col">
      {/* Top Action Bar */}
      <div className="px-4 sm:px-8 py-2.5 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400">
          <span>{saveState === "saving" ? "Đang lưu..." : "Đã lưu"}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-md bg-neutral-100 dark:bg-neutral-800 p-0.5">
            <button
              type="button"
              onClick={() => setPreview(false)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                !preview
                  ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-2xs"
                  : "text-neutral-500"
              }`}
            >
              <Pencil className="w-3 h-3" />
              Chỉnh sửa
            </button>
            <button
              type="button"
              onClick={() => setPreview(true)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer ${
                preview
                  ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-2xs"
                  : "text-neutral-500"
              }`}
            >
              <Eye className="w-3 h-3" />
              Xem trước
            </button>
          </div>

          <button
            type="button"
            onClick={() => onUpdate(page.id, { is_favorite: !page.is_favorite })}
            className={`p-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer ${
              page.is_favorite ? "text-amber-500" : "text-neutral-400"
            }`}
            title="Yêu thích"
          >
            <Star
              className="w-4 h-4"
              fill={page.is_favorite ? "currentColor" : "none"}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm("Bạn có chắc muốn xóa trang này không?")) {
                onDelete(page.id);
              }
            }}
            className="p-1.5 rounded-md text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
            title="Xóa trang"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Editor Canvas */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-14 py-8">
        <div className="max-w-3xl mx-auto">
          {/* Icon + Title */}
          <div className="relative mb-5">
            <button
              type="button"
              onClick={() => setShowEmojiPicker((v) => !v)}
              className="text-4xl hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg p-1.5 -ml-1.5 transition cursor-pointer"
              title="Đổi biểu tượng"
            >
              {page.icon || "📄"}
            </button>

            {showEmojiPicker && (
              <div className="absolute z-20 mt-1 p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg flex flex-wrap gap-1 w-56">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setShowEmojiPicker(false);
                      onUpdate(page.id, { icon: emoji });
                    }}
                    className="text-xl p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                scheduleSave(e.target.value, content);
              }}
              placeholder="Tiêu đề trang..."
              className="w-full mt-2 text-3xl sm:text-4xl font-bold tracking-tight bg-transparent focus:outline-none placeholder:text-neutral-300 dark:placeholder:text-neutral-700"
            />
          </div>

          {/* Formatting Toolbar */}
          {!preview && (
            <div className="flex flex-wrap items-center gap-1 pb-3 mb-3 border-b border-neutral-100 dark:border-neutral-800/80 text-neutral-500">
              <button
                type="button"
                onClick={() => insertSnippet("# ")}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <Heading1 className="w-3.5 h-3.5" /> H1
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("## ")}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <Heading2 className="w-3.5 h-3.5" /> H2
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("- [ ] ")}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" /> Checklist
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("- ")}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <List className="w-3.5 h-3.5" /> Danh sách
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("> ")}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <Quote className="w-3.5 h-3.5" /> Trích dẫn
              </button>
              <button
                type="button"
                onClick={() => insertSnippet("```\n\n```")}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <Code className="w-3.5 h-3.5" /> Code
              </button>
            </div>
          )}

          {/* Content Area */}
          {preview ? (
            <div className="min-h-[260px] text-[15px] text-neutral-800 dark:text-neutral-200">
              {renderMarkdownPreview(content)}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                scheduleSave(title, e.target.value);
              }}
              placeholder="Bắt đầu viết ghi chú... (Hỗ trợ # Tiêu đề, - [ ] Checklist, > Trích dẫn)"
              rows={14}
              className="w-full min-h-[280px] resize-y bg-transparent text-[15px] leading-relaxed focus:outline-none placeholder:text-neutral-400"
            />
          )}

          {/* Linked Tasks Section */}
          <div className="mt-10 pt-6 border-t border-neutral-200/80 dark:border-neutral-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3">
              Công việc gắn với trang này ({linkedTasks.length})
            </h3>
            <div className="space-y-1.5 mb-3">
              {linkedTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200/70 dark:border-neutral-800 px-3 py-2 text-sm"
                >
                  <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={task.status === "done"}
                      onChange={() => onToggleTaskDone(task)}
                      className="h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                    />
                    <span
                      className={`truncate ${
                        task.status === "done"
                          ? "line-through text-neutral-400"
                          : ""
                      }`}
                    >
                      {task.title}
                    </span>
                  </label>
                  {task.due_date && (
                    <span className="text-xs text-neutral-400 shrink-0">
                      {task.due_date}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleQuickTaskSubmit} className="flex gap-2">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Thêm nhanh công việc liên quan đến trang này..."
                className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-400"
              />
              <button
                type="submit"
                className="flex items-center gap-1 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-3 py-1.5 text-xs font-medium hover:opacity-90 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
