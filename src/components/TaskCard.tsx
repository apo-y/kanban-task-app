"use client";

import { useState, type FormEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Comment, Task } from "@/lib/types";
import { validateComment } from "@/lib/validation";
import FieldError from "./FieldError";

type Props = {
  task: Task;
  comments: Comment[];
  currentUserId: string;
  onToggleComplete: () => void;
  onDelete: () => void;
  onAddComment: (body: string) => Promise<boolean>;
  onDeleteComment: (comment: Comment) => void;
};

const VISIBLE_COMMENTS = 3;

const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export default function TaskCard({
  task,
  comments,
  currentUserId,
  onToggleComplete,
  onDelete,
  onAddComment,
  onDeleteComment,
}: Props) {
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  const isDone = task.status === "done";
  const hiddenCount = Math.max(0, comments.length - VISIBLE_COMMENTS);
  const shownComments = showAll ? comments : comments.slice(-VISIBLE_COMMENTS);
  const errorId = `comment-error-${task.id}`;

  async function handleSubmitComment(e: FormEvent) {
    e.preventDefault();
    const message = validateComment(commentText);
    setCommentError(message);
    if (message) return;

    setIsSending(true);
    const ok = await onAddComment(commentText);
    setIsSending(false);
    if (ok) setCommentText("");
  }

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-xl border bg-white dark:bg-slate-800 p-4 transition-shadow ${
        isDragging
          ? "border-dashed border-indigo-300 dark:border-indigo-500/60 opacity-40"
          : "border-slate-200 dark:border-slate-700 shadow-sm hover:border-slate-300 dark:hover:border-slate-500 hover:shadow"
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`「${task.title}」をドラッグして移動`}
          className="-ml-1 mt-0.5 shrink-0 cursor-grab touch-none rounded px-1 text-slate-300 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-500 dark:hover:text-slate-300 active:cursor-grabbing"
        >
          ⠿
        </button>
        <input
          type="checkbox"
          checked={isDone}
          onChange={onToggleComplete}
          className="mt-1 h-4 w-4 shrink-0 accent-indigo-600 dark:accent-indigo-500"
          aria-label={isDone ? "未完了に戻す" : "完了にする"}
        />
        <p
          className={`flex-1 break-words text-sm leading-relaxed ${
            isDone ? "text-slate-400 dark:text-slate-500 line-through" : "text-slate-800 dark:text-slate-100"
          }`}
        >
          {task.title}
        </p>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`「${task.title}」を削除`}
          className="shrink-0 rounded-full px-1.5 py-0.5 text-slate-400 dark:text-slate-500 transition hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400"
        >
          ×
        </button>
      </div>

      <div className="mt-3 border-t border-slate-100 dark:border-slate-700 pt-3">
        {comments.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500">コメントはありません</p>
        ) : (
          <>
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="mb-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {showAll ? "最新3件のみ表示" : `すべて表示（${comments.length}件）`}
              </button>
            )}
            <ul className="space-y-1.5">
              {shownComments.map((c) => (
                <li key={c.id} className="group rounded-md bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {c.author?.display_name ?? "（不明）"}
                    </span>
                    <time dateTime={c.created_at}>{dateFormat.format(new Date(c.created_at))}</time>
                    {c.user_id === currentUserId && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(c)}
                        aria-label="コメントを削除"
                        className="ml-auto rounded px-1 text-slate-400 dark:text-slate-500 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-slate-700 dark:text-slate-200">{c.body}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        <form onSubmit={handleSubmitComment} className="mt-2" noValidate>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="コメントを追加..."
              aria-label={`「${task.title}」へのコメント`}
              aria-invalid={Boolean(commentError)}
              aria-describedby={errorId}
              className="min-w-0 flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending}
              className="shrink-0 rounded-md bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 transition hover:bg-indigo-100 dark:hover:bg-indigo-500/25 disabled:opacity-50"
            >
              追加
            </button>
          </div>
          <FieldError id={errorId} message={commentError} />
        </form>
      </div>
    </article>
  );
}
