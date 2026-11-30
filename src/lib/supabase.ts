import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// @supabase/ssr のブラウザ用クライアント。セッションは Cookie に保存される。
// anon キーはブラウザに公開される前提のキーで、データの保護は DB の RLS で行う。
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createBrowserClient<Database>(supabaseUrl as string, supabaseAnonKey as string)
  : null;
