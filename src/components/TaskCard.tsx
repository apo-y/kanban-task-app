"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  PRIORITIES,
  type Comment,
  type Task,
  type TaskChanges,
  type TaskPriority,
} from "@/lib/types";
import { validateComment } from "@/lib/validation";
import { daysUntil, dueState, formatDue, type DueState } from "@/lib/due";
import { useI18n, type Msg } from "@/lib/i18n";
import FieldError from "./FieldError";

type Props = {
  task: Task;
  comments: Comment[];
  currentUserId: string;
  // 並び順が「手動」以外のときはドラッグできない
  draggable: boolean;
  onToggleComplete: () => void;
  onDelete: () => void;
  onUpdate: (changes: TaskChanges) => void;
  onAddComment: (body: string) => Promise<boolean>;
  onDeleteComment: (comment: Comment) => void;
};

const VISIBLE_COMMENTS = 3;

export const PRIORITY_STYLE: Record<TaskPriority, string> = {
  high: "border-red-200 bg-red-50 text-red-700 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-300",
  medium:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300",
  low: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300",
};

const DUE_STYLE: Record<DueState, string> = {
  overdue: "border-red-300 bg-red-50 text-red-700 dark:border-red-500/50 dark:bg-red-500/15 dark:text-red-300",
  today:
    "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-300",
  tomorrow:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300",
  soon: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-700/40 dark:text-slate-200",
  later: "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-600 dark:bg-slate-700/40 dark:text-slate-300",
};

const NEUTRAL_DUE_STYLE =
  "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-600 dark:bg-slate-700/40 dark:text-slate-400";

const pillClass =
  "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500";

export default function TaskCard({
  task,
  comments,
  currentUserId,
  draggable,
  onToggleComplete,
  onDelete,
  onUpdate,
  onAddComment,
  onDeleteComment,
}: Props) {
  const { t, languageTag } = useI18n();
  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState<Msg | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id, disabled: !draggable });

  const dateFormat = useMemo(
    () =>
      new Intl.DateTimeFormat(languageTag, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [languageTag],
  );

  const isDone = task.status === "done";
  const hiddenCount = Math.max(0, comments.length - VISIBLE_COMMENTS);
  const shownComments = showAll ? comments : comments.slice(-VISIBLE_COMMENTS);
  const errorId = `comment-error-${task.id}`;

  // 期限の表示（完了済みのタスクは強調しない）
  const due = task.due_date;
  const state = due ? dueState(due) : null;
  const dueText = due ? formatDue(due, languageTag) : "";
  let dueNote = "";
  if (due && state && !isDone) {
    if (state === "overdue") dueNote = t("due.overdue");
    else if (state === "today") dueNote = t("due.today");
    else if (state === "tomorrow") dueNote = t("due.tomorrow");
    else if (state === "soon") dueNote = t("due.daysLeft", { days: daysUntil(due) });
  }

  // 日付の入力欄は見えないように置き、ボタンからカレンダーを開く
  function openDatePicker() {
    const input = dateInputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      input.focus();
    }
  }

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
      } ${task.priority === "high" && !isDone && !isDragging ? "border-l-4 border-l-red-400 dark:border-l-red-500" : ""}`}
    >
      <div className="flex items-start gap-2">
        {draggable && (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={t("card.dragHandle", { title: task.title })}
            className="-ml-1 mt-0.5 shrink-0 cursor-grab touch-none rounded px-1 text-slate-300 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-500 dark:hover:text-slate-300 active:cursor-grabbing"
          >
            ⠿
          </button>
        )}
        <input
          type="checkbox"
          checked={isDone}
          onChange={onToggleComplete}
          className="mt-1 h-4 w-4 shrink-0 accent-indigo-600 dark:accent-indigo-500"
          aria-label={t(isDone ? "card.markTodo" : "card.markDone")}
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
          aria-label={t("card.delete", { title: task.title })}
          className="shrink-0 rounded-full px-1.5 py-0.5 text-slate-400 dark:text-slate-500 transition hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400"
        >
          ×
        </button>
      </div>

      {/* 優先度・期限 */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="relative inline-flex">
          <select
            value={task.priority}
            onChange={(e) => onUpdate({ priority: e.target.value as TaskPriority })}
            aria-label={t("card.priorityLabel", { title: task.title })}
            className={`${pillClass} cursor-pointer appearance-none pr-5 ${PRIORITY_STYLE[task.priority]} [&>option]:bg-white [&>option]:text-slate-800 dark:[&>option]:bg-slate-800 dark:[&>option]:text-slate-100`}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {t("board.priority")}: {t(`priority.${p}`)}
              </option>
            ))}
          </select>
          <ChevronIcon className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 opacity-70" />
        </span>

        <span className="relative inline-flex">
          <button
            type="button"
            onClick={openDatePicker}
            aria-label={
              due
                ? t("card.dueLabel", { title: task.title, due: dueText })
                : t("card.setDueLabel", { title: task.title })
            }
            className={`${pillClass} ${
              !due
                ? "border-dashed border-slate-300 text-slate-400 hover:border-slate-400 hover:text-slate-600 dark:border-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
                : isDone
                  ? NEUTRAL_DUE_STYLE
                  : DUE_STYLE[state!]
            }`}
          >
            <CalendarIcon />
            {due ? (
              <>
                <time dateTime={due}>{dueText}</time>
                {dueNote && <span>· {dueNote}</span>}
              </>
            ) : (
              t("card.setDue")
            )}
          </button>
          <input
            ref={dateInputRef}
            type="date"
            tabIndex={-1}
            aria-hidden="true"
            value={due ?? ""}
            onChange={(e) => onUpdate({ due_date: e.target.value || null })}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          />
        </span>
        {due && (
          <button
            type="button"
            onClick={() => onUpdate({ due_date: null })}
            aria-label={t("card.clearDue", { title: task.title })}
            title={t("card.clearDue", { title: task.title })}
            className="rounded-full px-1 text-xs text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-300"
          >
            ×
          </button>
        )}
      </div>

      <div className="mt-3 border-t border-slate-100 dark:border-slate-700 pt-3">
        {comments.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500">{t("card.noComments")}</p>
        ) : (
          <>
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="mb-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {showAll ? t("card.showLatest") : t("card.showAll", { count: comments.length })}
              </button>
            )}
            <ul className="space-y-1.5">
              {shownComments.map((c) => (
                <li key={c.id} className="group rounded-md bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {c.author?.display_name ?? t("card.unknownAuthor")}
                    </span>
                    <time dateTime={c.created_at}>{dateFormat.format(new Date(c.created_at))}</time>
                    {c.user_id === currentUserId && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(c)}
                        aria-label={t("card.deleteComment")}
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
              placeholder={t("card.commentPlaceholder")}
              aria-label={t("card.commentLabel", { title: task.title })}
              aria-invalid={Boolean(commentError)}
              aria-describedby={errorId}
              className="min-w-0 flex-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs text-slate-700 dark:text-slate-200 focus:border-indigo-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending}
              className="shrink-0 rounded-md bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 transition hover:bg-indigo-100 dark:hover:bg-indigo-500/25 disabled:opacity-50"
            >
              {t("common.add")}
            </button>
          </div>
          <FieldError id={errorId} message={commentError} />
        </form>
      </div>
    </article>
  );
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function ChevronIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="10"
      height="10"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
