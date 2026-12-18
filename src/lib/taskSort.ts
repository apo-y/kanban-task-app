import type { Task, TaskPriority } from "./types";

// カラム内の並び順。"manual" はドラッグ&ドロップで決めた順（position）
export type SortMode = "manual" | "priority" | "due";

export const SORT_MODES: SortMode[] = ["manual", "priority", "due"];

const SORT_STORAGE_KEY = "kanban:sort";

const PRIORITY_RANK: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

function compareDue(a: Task, b: Task): number {
  if (a.due_date === b.due_date) return 0;
  // 期限なしは最後
  if (!a.due_date) return 1;
  if (!b.due_date) return -1;
  return a.due_date < b.due_date ? -1 : 1;
}

function comparePriority(a: Task, b: Task): number {
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
}

export function sortTasks(tasks: Task[], mode: SortMode): Task[] {
  if (mode === "manual") return tasks;
  return [...tasks].sort((a, b) => {
    const primary = mode === "priority" ? comparePriority(a, b) : compareDue(a, b);
    const secondary = mode === "priority" ? compareDue(a, b) : comparePriority(a, b);
    return primary || secondary || a.position - b.position;
  });
}

export function readSortMode(): SortMode {
  try {
    const value = localStorage.getItem(SORT_STORAGE_KEY);
    return SORT_MODES.includes(value as SortMode) ? (value as SortMode) : "manual";
  } catch {
    return "manual";
  }
}

export function writeSortMode(mode: SortMode) {
  try {
    localStorage.setItem(SORT_STORAGE_KEY, mode);
  } catch {
    // 保存できない環境では、この画面の表示だけ切り替える
  }
}
