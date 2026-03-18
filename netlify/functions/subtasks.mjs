import { getDb } from "./db.mjs";

export default async (req) => {
  const sql = getDb();
  const url = new URL(req.url);

  try {
    if (req.method === "POST") {
      const body = await req.json();
      const { task_id, title } = body;

      if (!task_id || !title) {
        return Response.json({ error: "task_id and title are required" }, { status: 400 });
      }

      const result = await sql`
        INSERT INTO subtasks (task_id, title, checked)
        VALUES (${task_id}, ${title}, false)
        RETURNING *
      `;

      return Response.json(result[0], { status: 201 });
    }

    if (req.method === "PUT") {
      const body = await req.json();
      const { id, checked } = body;

      if (id === undefined || checked === undefined) {
        return Response.json({ error: "id and checked are required" }, { status: 400 });
      }

      const result = await sql`
        UPDATE subtasks SET checked = ${Boolean(checked)} WHERE id = ${id}
        RETURNING *
      `;

      if (result.length === 0) {
        return Response.json({ error: "Subtask not found" }, { status: 404 });
      }

      return Response.json(result[0]);
    }

    if (req.method === "DELETE") {
      const id = url.searchParams.get("id");
      if (!id) {
        return Response.json({ error: "ID is required" }, { status: 400 });
      }

      await sql`DELETE FROM subtasks WHERE id = ${id}`;
      return Response.json({ message: "Subtask deleted" });
    }

    return Response.json({ error: "Method not allowed" }, { status: 405 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
};
