"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { supabase } from "@/lib/supabase";
import { fetchBoard, type BoardData } from "@/lib/board";
import { positionAtEnd, positionBetween } from "@/lib/position";
import { validateTaskTitle } from "@/lib/validation";
import { STATUSES, type Comment, type Task, type TaskStatus } from "@/lib/types";
import FieldError from "./FieldError";
import TaskColumn from "./TaskColumn";

type Props = {
  userId: string;
};

type Columns = Record<TaskStatus, Task[]>;

type PendingDelete = {
  task: Task;
  commentCount: number;
  timer: ReturnType<typeof setTimeout>;
};

const UNDO_MS = 5000;
const SAVE_ERROR = "保存に失敗しました。もう一度お試しください";
const DELETED_ERROR = "このタスクは削除されています";
const COLUMN_PREFIX = "column-";

function toColumns(tasks: Task[]): Columns {
  const cols: Columns = { todo: [], done: [] };
  for (const t of [...tasks].sort((a, b) => a.position - b.position)) {
    cols[t.status].push(t);
  }
  return cols;
}

function omitKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const next = { ...record };
  delete next[key];
  return next;
}

function findColumn(cols: Columns, id: string): TaskStatus | null {
  if (id.startsWith(COLUMN_PREFIX)) return id.slice(COLUMN_PREFIX.length) as TaskStatus;
  return STATUSES.find((s) => cols[s].some((t) => t.id === id)) ?? null;
}

export default function KanbanBoard({ userId }: Props) {
  const { data, error: fetchError, isLoading, mutate } = useSWR(["board", userId], fetchBoard);

  const [newTitle, setNewTitle] = useState("");
  const [titleError, setTitleError] = useState("");
  const [actionError, setActionError] = useState("");
  const [pendingDeletes, setPendingDeletes] = useState<Record<string, PendingDelete>>({});
  const [lastDeletedId, setLastDeletedId] = useState<string | null>(null);
  // ドラッグ中だけ使う並び（ドロップ位置のプレビュー）
  const [dragColumns, setDragColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const comments = data?.comments ?? {};
  const visibleTasks = (data?.tasks ?? []).filter((t) => !pendingDeletes[t.id]);
  const columns = dragColumns ?? toColumns(visibleTasks);
  const activeTask = activeId ? visibleTasks.find((t) => t.id === activeId) : undefined;

  // ---------- 共通処理 ----------

  const updateLocal = useCallback(
    (fn: (current: BoardData) => BoardData) =>
      mutate((current) => (current ? fn(current) : current), { revalidate: false }),
    [mutate],
  );

  const handleFailure = useCallback(
    (message: string) => {
      setActionError(message);
      mutate(); // 画面を DB の状態（＝操作前）に戻す
    },
    [mutate],
  );

  // 楽観的に画面へ反映してから DB に保存する（4.3）
  async function saveTask(task: Task, changes: Partial<Pick<Task, "status" | "position">>) {
    setActionError("");
    updateLocal((cur) => ({
      ...cur,
      tasks: cur.tasks.map((t) => (t.id === task.id ? { ...t, ...changes } : t)),
    }));

    const { data: rows, error } = await supabase!
      .from("tasks")
      .update(changes)
      .eq("id", task.id)
      .select("id");

    if (error) handleFailure(SAVE_ERROR);
    else if (!rows || rows.length === 0) handleFailure(DELETED_ERROR);
  }

  // ---------- リアルタイム同期（4.6） ----------

  useEffect(() => {
    let subscribedOnce = false;
    const channel = supabase!
      .channel(`board-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `user_id=eq.${userId}` },
        () => mutate(),
      )
      // comments は RLS により自分のタスクのコメントだけが届く
      .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, () =>
        mutate(),
      )
      .subscribe((status) => {
        // 再接続したときは、切断中の変更を取りこぼさないよう取得し直す
        if (status === "SUBSCRIBED") {
          if (subscribedOnce) mutate();
          subscribedOnce = true;
        }
      });

    return () => {
      supabase!.removeChannel(channel);
    };
  }, [userId, mutate]);

  // ---------- タスク追加 ----------

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    const message = validateTaskTitle(newTitle);
    setTitleError(message);
    if (message) return;

    setActionError("");
    const title = newTitle.trim();
    setNewTitle("");

    const { data: inserted, error } = await supabase!
      .from("tasks")
      .insert({
        title,
        status: "todo",
        position: positionAtEnd(columns.todo.map((t) => t.position)),
      })
      .select()
      .single();

    if (error) {
      setNewTitle(title);
      setActionError(SAVE_ERROR);
      return;
    }
    updateLocal((cur) => ({ ...cur, tasks: [...cur.tasks, inserted as Task] }));
  }

  // ---------- 完了切り替え ----------

  function handleToggleComplete(task: Task) {
    const status: TaskStatus = task.status === "done" ? "todo" : "done";
    // 移動先カラムの末尾に置く
    const position = positionAtEnd(columns[status].map((t) => t.position));
    saveTask(task, { status, position });
  }

  // ---------- 削除（5秒以内なら元に戻せる） ----------

  const commitDelete = useCallback(
    async (taskId: string) => {
      setPendingDeletes((cur) => omitKey(cur, taskId));
      setLastDeletedId((id) => (id === taskId ? null : id));
      const { error } = await supabase!.from("tasks").delete().eq("id", taskId);
      if (error) {
        handleFailure("タスクの削除に失敗しました。もう一度お試しください");
        return;
      }
      updateLocal((cur) => {
        return {
          tasks: cur.tasks.filter((t) => t.id !== taskId),
          comments: omitKey(cur.comments, taskId),
        };
      });
    },
    [handleFailure, updateLocal],
  );

  function handleDeleteTask(task: Task) {
    setActionError("");
    const timer = setTimeout(() => commitDelete(task.id), UNDO_MS);
    setPendingDeletes((cur) => ({
      ...cur,
      [task.id]: { task, commentCount: comments[task.id]?.length ?? 0, timer },
    }));
    setLastDeletedId(task.id);
  }

  function handleUndoDelete(taskId: string) {
    const pending = pendingDeletes[taskId];
    if (!pending) return;
    clearTimeout(pending.timer);
    setPendingDeletes((cur) => omitKey(cur, taskId));
    setLastDeletedId(null);
  }

  // 画面を離れる（ログアウト等）ときは、取り消し待ちの削除を確定させる
  const pendingRef = useRef(pendingDeletes);
  useEffect(() => {
    pendingRef.current = pendingDeletes;
  }, [pendingDeletes]);
  useEffect(() => {
    return () => {
      for (const [id, p] of Object.entries(pendingRef.current)) {
        clearTimeout(p.timer);
        supabase!.from("tasks").delete().eq("id", id).then();
      }
    };
  }, []);

  // ---------- コメント ----------

  async function handleAddComment(taskId: string, body: string): Promise<boolean> {
    setActionError("");
    const { data: inserted, error } = await supabase!
      .from("comments")
      .insert({ task_id: taskId, body: body.trim() })
      .select("*, author:profiles(display_name)")
      .single();

    if (error) {
      // 外部キー違反・RLS 違反 ＝ タスクが既に削除されている
      if (error.code === "23503" || error.code === "42501") handleFailure(DELETED_ERROR);
      else setActionError(SAVE_ERROR);
      return false;
    }
    updateLocal((cur) => ({
      ...cur,
      comments: {
        ...cur.comments,
        [taskId]: [...(cur.comments[taskId] ?? []), inserted as Comment],
      },
    }));
    return true;
  }

  async function handleDeleteComment(comment: Comment) {
    setActionError("");
    updateLocal((cur) => ({
      ...cur,
      comments: {
        ...cur.comments,
        [comment.task_id]: (cur.comments[comment.task_id] ?? []).filter(
          (c) => c.id !== comment.id,
        ),
      },
    }));
    const { error } = await supabase!.from("comments").delete().eq("id", comment.id);
    if (error) handleFailure(SAVE_ERROR);
  }

  // ---------- ドラッグ&ドロップ（4.2） ----------

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // スマートフォンはスクロールと区別するため長押し（250ms）で開始する
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
    setDragColumns(toColumns(visibleTasks));
  }

  // 別カラムの上に来たら、プレビュー上でカードをそのカラムへ移す
  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || !dragColumns) return;
    const activeKey = String(active.id);
    const overKey = String(over.id);
    const from = findColumn(dragColumns, activeKey);
    const to = findColumn(dragColumns, overKey);
    if (!from || !to || from === to) return;

    const moving = dragColumns[from].find((t) => t.id === activeKey)!;
    const target = dragColumns[to];
    const overIndex = target.findIndex((t) => t.id === overKey);
    const insertAt = overIndex >= 0 ? overIndex : target.length;
    setDragColumns({
      ...dragColumns,
      [from]: dragColumns[from].filter((t) => t.id !== activeKey),
      [to]: [...target.slice(0, insertAt), { ...moving, status: to }, ...target.slice(insertAt)],
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const preview = dragColumns;
    setActiveId(null);
    setDragColumns(null);
    if (!over || !preview) return;

    const activeKey = String(active.id);
    const column = findColumn(preview, activeKey);
    if (!column) return;

    // 同じカラム内での並び替え
    let ordered = preview[column];
    const from = ordered.findIndex((t) => t.id === activeKey);
    const to = ordered.findIndex((t) => t.id === String(over.id));
    if (to >= 0 && from !== to) ordered = arrayMove(ordered, from, to);

    const index = ordered.findIndex((t) => t.id === activeKey);
    const original = visibleTasks.find((t) => t.id === activeKey);
    if (!original) return;

    const prev = ordered[index - 1];
    const next = ordered[index + 1];
    const unchanged =
      original.status === column &&
      (!prev || prev.position < original.position) &&
      (!next || next.position > original.position);
    if (unchanged) return;

    saveTask(original, {
      status: column,
      position: positionBetween(prev?.position, next?.position),
    });
  }

  function handleDragCancel() {
    setActiveId(null);
    setDragColumns(null);
  }

  // ---------- 表示 ----------

  const lastDeleted = lastDeletedId ? pendingDeletes[lastDeletedId] : undefined;

  return (
    <main className="flex-1 p-4 sm:p-6">
      <form onSubmit={handleAddTask} className="mb-6" noValidate>
        <div className="flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="新しいタスクを入力..."
            aria-label="新しいタスク名"
            aria-invalid={Boolean(titleError)}
            aria-describedby="new-task-error"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-slate-800 dark:text-slate-100 shadow-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-indigo-600 px-6 py-2.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            追加
          </button>
        </div>
        <FieldError id="new-task-error" message={titleError} />
      </form>

      {actionError && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 dark:bg-red-500/10 px-4 py-2 text-sm text-red-600 dark:text-red-400">
          {actionError}
        </p>
      )}

      {fetchError ? (
        <div className="rounded-lg bg-red-50 dark:bg-red-500/10 px-4 py-4 text-sm text-red-600 dark:text-red-400">
          <p className="mb-2">タスクの取得に失敗しました。</p>
          <button
            type="button"
            onClick={() => mutate()}
            className="rounded-md border border-red-200 dark:border-red-500/40 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
          >
            再読み込み
          </button>
        </div>
      ) : isLoading ? (
        <p className="text-slate-500 dark:text-slate-400">読み込み中...</p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
          accessibility={{
            screenReaderInstructions: {
              draggable:
                "スペースキーでカードを持ち上げ、矢印キーで移動し、もう一度スペースキーで置きます。Esc キーで取り消します。",
            },
          }}
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {STATUSES.map((status) => (
              <TaskColumn
                key={status}
                status={status}
                droppableId={COLUMN_PREFIX + status}
                tasks={columns[status]}
                comments={comments}
                currentUserId={userId}
                onToggleComplete={handleToggleComplete}
                onDelete={handleDeleteTask}
                onAddComment={handleAddComment}
                onDeleteComment={handleDeleteComment}
              />
            ))}
          </div>
          <DragOverlay>
            {activeTask && (
              <div className="rounded-xl border border-indigo-300 dark:border-indigo-500/60 bg-white dark:bg-slate-800 p-4 text-sm text-slate-800 dark:text-slate-100 shadow-lg">
                {activeTask.title}
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {lastDeleted && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-slate-800 px-4 dark:ring-1 dark:ring-slate-600 py-3 text-sm text-white shadow-lg"
        >
          <p className="flex-1">
            「{lastDeleted.task.title}」を削除しました
            {lastDeleted.commentCount > 0 && `（コメント${lastDeleted.commentCount}件も削除）`}
          </p>
          <button
            type="button"
            onClick={() => handleUndoDelete(lastDeleted.task.id)}
            className="shrink-0 rounded-md px-2 py-1 font-semibold text-indigo-300 hover:bg-slate-700"
          >
            元に戻す
          </button>
        </div>
      )}
    </main>
  );
}
