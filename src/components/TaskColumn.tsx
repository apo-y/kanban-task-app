"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Comment, Task, TaskChanges, TaskStatus } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import TaskCard from "./TaskCard";

type Props = {
  status: TaskStatus;
  droppableId: string;
  tasks: Task[];
  comments: Record<string, Comment[]>;
  currentUserId: string;
  draggable: boolean;
  onToggleComplete: (task: Task) => void;
  onDelete: (task: Task) => void;
  onUpdate: (task: Task, changes: TaskChanges) => void;
  onAddComment: (taskId: string, body: string) => Promise<boolean>;
  onDeleteComment: (comment: Comment) => void;
};

const ACCENT: Record<TaskStatus, string> = {
  todo: "bg-amber-400",
  done: "bg-emerald-400",
};

export default function TaskColumn({
  status,
  droppableId,
  tasks,
  comments,
  currentUserId,
  draggable,
  onToggleComplete,
  onDelete,
  onUpdate,
  onAddComment,
  onDeleteComment,
}: Props) {
  const { t } = useI18n();
  const { setNodeRef, isOver } = useDroppable({ id: droppableId });
  const title = t(`status.${status}`);

  return (
    <section
      aria-label={t("column.label", { title, count: tasks.length })}
      className={`flex flex-col rounded-2xl border bg-white dark:bg-slate-900 transition ${
        isOver ? "border-indigo-300 dark:border-indigo-500/60 ring-2 ring-indigo-100 dark:ring-indigo-500/20" : "border-slate-200 dark:border-slate-700"
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4">
        <h2 className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
          <span className={`h-2.5 w-2.5 rounded-full ${ACCENT[status]}`} />
          {t("column.heading", { title, count: tasks.length })}
        </h2>
      </div>
      <SortableContext
        id={droppableId}
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div ref={setNodeRef} className="flex min-h-[140px] flex-1 flex-col gap-3 p-4">
          {tasks.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-400 dark:text-slate-500">{t("column.empty")}</p>
          )}
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              comments={comments[task.id] ?? []}
              currentUserId={currentUserId}
              draggable={draggable}
              onToggleComplete={() => onToggleComplete(task)}
              onDelete={() => onDelete(task)}
              onUpdate={(changes) => onUpdate(task, changes)}
              onAddComment={(body) => onAddComment(task.id, body)}
              onDeleteComment={onDeleteComment}
            />
          ))}
        </div>
      </SortableContext>
    </section>
  );
}
