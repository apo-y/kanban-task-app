import type { Database } from "./database.types";

type Tables = Database["public"]["Tables"];

export type TaskStatus = "todo" | "done";

export type Profile = Tables["profiles"]["Row"];

export type Task = Omit<Tables["tasks"]["Row"], "status"> & {
  status: TaskStatus;
};

export type Comment = Tables["comments"]["Row"] & {
  // 投稿者の表示名（profiles と結合して取得する。コメントには複製して保存しない）
  author: { display_name: string } | null;
};

export const STATUSES: TaskStatus[] = ["todo", "done"];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "未完了",
  done: "完了済み",
};
