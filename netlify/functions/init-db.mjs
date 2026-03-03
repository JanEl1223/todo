import { getDb } from "./db.mjs";

export default async (req) => {
  const sql = getDb();

  try {
    await sql`
      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'Pending'
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS subtasks (
        id SERIAL PRIMARY KEY,
        task_id INTEGER NOT NULL,
        title VARCHAR(255) NOT NULL,
        checked BOOLEAN DEFAULT FALSE,
        CONSTRAINT fk_task
          FOREIGN KEY (task_id)
          REFERENCES tasks(id)
          ON DELETE CASCADE
      )
    `;

    return Response.json({ message: "Database schema initialized successfully" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
};
