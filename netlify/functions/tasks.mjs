import { getDb } from "./db.mjs";

export default async (req) => {
  const sql = getDb();
  const url = new URL(req.url);

  try {
    if (req.method === "GET") {
      const id = url.searchParams.get("id");

      if (id) {
        const tasks = await sql`SELECT * FROM tasks WHERE id = ${id}`;
        if (tasks.length === 0) {
          return Response.json({ error: "Task not found" }, { status: 404 });
        }
        const subtasks = await sql`SELECT * FROM subtasks WHERE task_id = ${id} ORDER BY id ASC`;
        return Response.json({ task: tasks[0], subtasks });
      }

      const tasks = await sql`SELECT * FROM tasks ORDER BY id DESC`;
      return Response.json(tasks);
    }

    if (req.method === "POST") {
      const body = await req.json();
      const { title, description } = body;

      if (!title) {
        return Response.json({ error: "Title is required" }, { status: 400 });
      }

      const result = await sql`
        INSERT INTO tasks (title, description, status)
        VALUES (${title}, ${description || ""}, 'Pending')
        RETURNING *
      `;

      return Response.json(result[0], { status: 201 });
    }

    if (req.method === "PUT") {
      const body = await req.json();
      const { id, title, description, status } = body;

      if (!id || !title) {
        return Response.json({ error: "ID and title are required" }, { status: 400 });
      }

      const result = await sql`
        UPDATE tasks
        SET title = ${title}, description = ${description || ""}, status = ${status || "Pending"}
        WHERE id = ${id}
        RETURNING *
      `;

      if (result.length === 0) {
        return Response.json({ error: "Task not found" }, { status: 404 });
      }

      return Response.json(result[0]);
    }

    if (req.method === "DELETE") {
      const id = url.searchParams.get("id");
      if (!id) {
        return Response.json({ error: "ID is required" }, { status: 400 });
      }

      await sql`DELETE FROM tasks WHERE id = ${id}`;
      return Response.json({ message: "Task deleted" });
    }

    return Response.json({ error: "Method not allowed" }, { status: 405 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
};
