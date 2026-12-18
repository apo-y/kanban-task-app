"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { fetchProfile } from "@/lib/board";
import AccountSettings from "@/components/AccountSettings";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageSelect from "@/components/LanguageSelect";
import { useI18n } from "@/lib/i18n";

export default function AccountPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const { t } = useI18n();
  const { data: profile } = useSWR(user ? ["profile", user.id] : null, () =>
    fetchProfile(user!.id),
  );

  // 未ログインの場合はトップ（ログイン画面）へ戻す
  useEffect(() => {
    if (isSupabaseConfigured && !isLoading && !user) router.replace("/");
  }, [isLoading, user, router]);

  if (!isSupabaseConfigured || isLoading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center bg-white dark:bg-slate-950 p-6">
        <p className="text-slate-500 dark:text-slate-400">{t("common.loading")}</p>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-slate-50 dark:bg-slate-950">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-4 sm:px-6">
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">{t("header.account")}</h1>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <LanguageSelect />
          <ThemeToggle />
          <Link
            href="/"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 sm:px-4"
          >
            {t("account.backToBoard")}
          </Link>
        </div>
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
