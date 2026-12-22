import * as SQLite from "expo-sqlite";

export type Task = {
  id: number;
  title: string;
  date: string;
  priority: string;
  completed: boolean;
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb() {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync("studyflow.db");
  return dbPromise;
}

export async function initDatabase() {
  const db = await getDb();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      dueDate TEXT,
      priority TEXT DEFAULT 'Moyenne',
      completed INTEGER DEFAULT 0
    );
  `);
}

export async function getTasks(): Promise<Task[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    title: string;
    date: string;
    priority: string;
    completed: number;
  }>(
    "SELECT id, title, dueDate AS date, priority, completed FROM tasks ORDER BY id DESC"
  );
  return rows.map((r) => ({ ...r, completed: r.completed === 1 }));
}

export async function addTask(title: string, date: string, priority: string) {
  const db = await getDb();
  const result = await db.runAsync(
    "INSERT INTO tasks (title, dueDate, priority, completed) VALUES (?, ?, ?, 0)",
    title,
    date,
    priority
  );
  return result.lastInsertRowId;
}

export async function updateTask(
  id: number,
  title: string,
  date: string,
  priority: string
) {
  const db = await getDb();
  await db.runAsync(
    "UPDATE tasks SET title = ?, dueDate = ?, priority = ? WHERE id = ?",
    title,
    date,
    priority,
    id
  );
}

export async function setCompleted(id: number, completed: boolean) {
  const db = await getDb();
  await db.runAsync(
    "UPDATE tasks SET completed = ? WHERE id = ?",
    completed ? 1 : 0,
    id
  );
}

export async function deleteTaskById(id: number) {
  const db = await getDb();
  await db.runAsync("DELETE FROM tasks WHERE id = ?", id);
}