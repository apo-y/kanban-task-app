"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { fetchProfile } from "@/lib/board";
import AccountSettings from "@/components/AccountSettings";

export default function AccountPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const { data: profile } = useSWR(user ? ["profile", user.id] : null, () =>
    fetchProfile(user!.id),
  );

  // 未ログインの場合はトップ（ログイン画面）へ戻す
  useEffect(() => {
    if (isSupabaseConfigured && !isLoading && !user) router.replace("/");
  }, [isLoading, user, router]);

  if (!isSupabaseConfigured || isLoading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center bg-white p-6">
        <p className="text-slate-500">読み込み中...</p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
        <h1 className="text-lg font-bold text-slate-800">アカウント情報</h1>
        <Link
          href="/"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 sm:px-4"
        >
          ボードに戻る
        </Link>
      </header>
      <main className="mx-auto w-full max-w-lg space-y-6 p-4 sm:p-6">
        <AccountSettings
          userId={user.id}
          email={user.email ?? ""}
          displayName={profile?.display_name ?? ""}
          // Google だけで登録したユーザーはパスワードを持たない
          hasPassword={(user.app_metadata.providers ?? [user.app_metadata.provider]).includes(
            "email",
          )}
        />
      </main>
    </div>
  );
}
