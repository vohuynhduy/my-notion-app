import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { getUser } from "@netlify/identity";
import { randomUUID } from "node:crypto";

const db = getDatabase();

export default async (req: Request, context: Context) => {
  const user = await getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = context.params?.id;

  try {
    if (req.method === "GET") {
      if (id) {
        const [page] = await db.sql`
          SELECT id, title, icon, content, is_favorite, created_at, updated_at
          FROM pages
          WHERE id = ${id} AND user_id = ${user.id}
        `;
        if (!page) {
          return Response.json({ error: "Page not found" }, { status: 404 });
        }
        return Response.json({ page });
      }

      const pages = await db.sql`
        SELECT id, title, icon, content, is_favorite, created_at, updated_at
        FROM pages
        WHERE user_id = ${user.id}
        ORDER BY is_favorite DESC, updated_at DESC
      `;
      return Response.json({ pages });
    }

    if (req.method === "POST") {
      const body = (await req.json()) as {
        title?: string;
        icon?: string;
        content?: string;
        is_favorite?: boolean;
      };
      const newId = randomUUID();
      const title = (body.title ?? "Trang chưa đặt tên").trim() || "Trang chưa đặt tên";
      const icon = body.icon ?? "📄";
      const content = body.content ?? "";
      const isFavorite = Boolean(body.is_favorite);

      const [page] = await db.sql`
        INSERT INTO pages (id, user_id, title, icon, content, is_favorite)
        VALUES (${newId}, ${user.id}, ${title}, ${icon}, ${content}, ${isFavorite})
        RETURNING id, title, icon, content, is_favorite, created_at, updated_at
      `;
      return Response.json({ page }, { status: 201 });
    }

    if (req.method === "PATCH") {
      if (!id) {
        return Response.json({ error: "Missing page id" }, { status: 400 });
      }
      const body = (await req.json()) as {
        title?: string;
        icon?: string;
        content?: string;
        is_favorite?: boolean;
      };

      const [existing] = await db.sql`
        SELECT id, title, icon, content, is_favorite
        FROM pages
        WHERE id = ${id} AND user_id = ${user.id}
      `;
      if (!existing) {
        return Response.json({ error: "Page not found" }, { status: 404 });
      }

      const nextTitle = body.title !== undefined ? body.title : existing.title;
      const nextIcon = body.icon !== undefined ? body.icon : existing.icon;
      const nextContent = body.content !== undefined ? body.content : existing.content;
      const nextFav = body.is_favorite !== undefined ? Boolean(body.is_favorite) : existing.is_favorite;

      const [page] = await db.sql`
        UPDATE pages
        SET title = ${nextTitle},
            icon = ${nextIcon},
            content = ${nextContent},
            is_favorite = ${nextFav},
            updated_at = NOW()
        WHERE id = ${id} AND user_id = ${user.id}
        RETURNING id, title, icon, content, is_favorite, created_at, updated_at
      `;
      return Response.json({ page });
    }

    if (req.method === "DELETE") {
      if (!id) {
        return Response.json({ error: "Missing page id" }, { status: 400 });
      }
      await db.sql`
        DELETE FROM pages
        WHERE id = ${id} AND user_id = ${user.id}
      `;
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Method not allowed" }, { status: 405 });
  } catch (err) {
    console.error("pages function error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: ["/api/pages", "/api/pages/:id"],
};
