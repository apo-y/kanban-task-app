import type { Database } from "./database.types";

type Tables = Database["public"]["Tables"];

export type TaskStatus = "todo" | "done";

export type TaskPriority = "high" | "medium" | "low";

export type Profile = Tables["profiles"]["Row"];

export type Task = Omit<Tables["tasks"]["Row"], "status" | "priority"> & {
  status: TaskStatus;
  priority: TaskPriority;
  // 期限（"YYYY-MM-DD"）。未設定は null
  due_date: string | null;
};

// タスクのうち、画面から変更できる項目
export type TaskChanges = Partial<Pick<Task, "status" | "position" | "priority" | "due_date">>;

export type Comment = Tables["comments"]["Row"] & {
  // 投稿者の表示名（profiles と結合して取得する。コメントには複製して保存しない）
  author: { display_name: string } | null;
};

export const STATUSES: TaskStatus[] = ["todo", "done"];

export const PRIORITIES: TaskPriority[] = ["high", "medium", "low"];
