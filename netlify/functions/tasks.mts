import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { getUser } from "@netlify/identity";
import { randomUUID } from "node:crypto";

const db = getDatabase();

const VALID_STATUSES = new Set(["todo", "in_progress", "done"]);
const VALID_PRIORITIES = new Set(["low", "medium", "high"]);

export default async (req: Request, context: Context) => {
  const user = await getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = context.params?.id;

  try {
    if (req.method === "GET") {
      const tasks = await db.sql`
        SELECT id, page_id, title, description, status, priority, due_date, created_at, updated_at
        FROM tasks
        WHERE user_id = ${user.id}
        ORDER BY
          CASE status
            WHEN 'in_progress' THEN 1
            WHEN 'todo' THEN 2
            ELSE 3
          END,
          updated_at DESC
      `;
      return Response.json({ tasks });
    }

    if (req.method === "POST") {
      const body = (await req.json()) as {
        title?: string;
        description?: string;
        status?: string;
        priority?: string;
        due_date?: string | null;
        page_id?: string | null;
      };

      const title = (body.title ?? "").trim();
      if (!title) {
        return Response.json({ error: "Title is required" }, { status: 400 });
      }

      const status = VALID_STATUSES.has(body.status ?? "") ? body.status! : "todo";
      const priority = VALID_PRIORITIES.has(body.priority ?? "") ? body.priority! : "medium";
      const description = body.description ?? "";
      const dueDate = body.due_date || null;
      const pageId = body.page_id || null;
      const newId = randomUUID();

      const [task] = await db.sql`
        INSERT INTO tasks (id, user_id, page_id, title, description, status, priority, due_date)
        VALUES (${newId}, ${user.id}, ${pageId}, ${title}, ${description}, ${status}, ${priority}, ${dueDate})
        RETURNING id, page_id, title, description, status, priority, due_date, created_at, updated_at
      `;
      return Response.json({ task }, { status: 201 });
    }

    if (req.method === "PATCH") {
      if (!id) {
        return Response.json({ error: "Missing task id" }, { status: 400 });
      }
      const body = (await req.json()) as {
        title?: string;
        description?: string;
        status?: string;
        priority?: string;
        due_date?: string | null;
        page_id?: string | null;
      };

      const [existing] = await db.sql`
        SELECT id, page_id, title, description, status, priority, due_date
        FROM tasks
        WHERE id = ${id} AND user_id = ${user.id}
      `;
      if (!existing) {
        return Response.json({ error: "Task not found" }, { status: 404 });
      }

      const nextTitle = body.title !== undefined ? body.title.trim() || existing.title : existing.title;
      const nextDesc = body.description !== undefined ? body.description : existing.description;
      const nextStatus =
        body.status !== undefined && VALID_STATUSES.has(body.status)
          ? body.status
          : existing.status;
      const nextPriority =
        body.priority !== undefined && VALID_PRIORITIES.has(body.priority)
          ? body.priority
          : existing.priority;
      const nextDueDate = body.due_date !== undefined ? body.due_date || null : existing.due_date;
      const nextPageId = body.page_id !== undefined ? body.page_id || null : existing.page_id;

      const [task] = await db.sql`
        UPDATE tasks
        SET title = ${nextTitle},
            description = ${nextDesc},
            status = ${nextStatus},
            priority = ${nextPriority},
            due_date = ${nextDueDate},
            page_id = ${nextPageId},
            updated_at = NOW()
        WHERE id = ${id} AND user_id = ${user.id}
        RETURNING id, page_id, title, description, status, priority, due_date, created_at, updated_at
      `;
      return Response.json({ task });
    }

    if (req.method === "DELETE") {
      if (!id) {
        return Response.json({ error: "Missing task id" }, { status: 400 });
      }
      await db.sql`
        DELETE FROM tasks
        WHERE id = ${id} AND user_id = ${user.id}
      `;
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Method not allowed" }, { status: 405 });
  } catch (err) {
    console.error("tasks function error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: ["/api/tasks", "/api/tasks/:id"],
};
