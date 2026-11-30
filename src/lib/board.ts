import { supabase } from "./supabase";
import type { Comment, Task } from "./types";

export type BoardData = {
  tasks: Task[];
  comments: Record<string, Comment[]>;
};

// RLS により、ログイン中のユーザー自身のタスク・コメントだけが返る
export async function fetchBoard(): Promise<BoardData> {
  const { data: taskRows, error: taskError } = await supabase!
    .from("tasks")
    .select("*")
    .order("position", { ascending: true });
  if (taskError) throw new Error(taskError.message);

  const { data: commentRows, error: commentError } = await supabase!
    .from("comments")
    .select("*, author:profiles(display_name)")
    .order("created_at", { ascending: true });
  if (commentError) throw new Error(commentError.message);

  const comments: Record<string, Comment[]> = {};
  for (const c of commentRows ?? []) {
    (comments[c.task_id] ??= []).push(c as Comment);
  }

  return { tasks: (taskRows ?? []) as Task[], comments };
}

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase!
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error) throw new Error(error.message);
  return data;
}
