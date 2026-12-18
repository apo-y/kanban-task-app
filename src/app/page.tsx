"use client";

import useSWR from "swr";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/useAuth";
import { fetchProfile } from "@/lib/board";
import { msg, useI18n } from "@/lib/i18n";
import Header from "@/components/Header";
import LoginScreen from "@/components/LoginScreen";
import ResetPasswordScreen from "@/components/ResetPasswordScreen";
import KanbanBoard from "@/components/KanbanBoard";

export default function Home() {
  if (!isSupabaseConfigured) {
    return <SetupNotice />;
  }
  return <App />;
}

function App() {
  const {
    user,
    isLoading,
    sessionExpired,
    isRecovering,
    linkInvalid,
    oauthFailed,
    signOut,
    finishRecovery,
  } = useAuth();
  const { t } = useI18n();
  const { data: profile } = useSWR(user ? ["profile", user.id] : null, () =>
    fetchProfile(user!.id),
  );

  if (isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center bg-white dark:bg-slate-950 p-6">
        <p className="text-slate-500 dark:text-slate-400">{t("common.loading")}</p>
      </main>
    );
  }

  // 未ログインの場合はログイン画面を表示する（4.4）
  if (!user) {
    return (
      <LoginScreen
        notice={
          oauthFailed
            ? msg("notice.oauthFailed")
            : linkInvalid
              ? msg("notice.linkInvalid")
              : sessionExpired
                ? msg("notice.sessionExpired")
                : undefined
        }
      />
    );
  }

  // 「パスワードを忘れた方へ」のメール内リンクから戻った場合は、
  // ボードより先に新しいパスワードの登録画面を表示する
  if (isRecovering) {
    return (
      <ResetPasswordScreen
        email={user.email ?? ""}
        onDone={finishRecovery}
        onCancel={signOut}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-white dark:bg-slate-950">
      <Header
        email={user.email ?? ""}
        displayName={profile?.display_name ?? ""}
        onLogout={signOut}
      />
      <KanbanBoard userId={user.id} />
    </div>
  );
}

function SetupNotice() {
  return (
    <main className="flex flex-1 items-center justify-center bg-white dark:bg-slate-950 p-6">
      <div className="max-w-lg rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-6 text-amber-900 dark:text-amber-200 shadow-sm">
        <h1 className="mb-2 text-lg font-bold">Supabase の設定が必要です</h1>
        <p className="text-sm leading-relaxed">
          <code>.env.local</code> に <code>NEXT_PUBLIC_SUPABASE_URL</code> と{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> を設定し、
          <code>supabase/schema.sql</code> を Supabase の SQL Editor で実行してから、
          開発サーバーを再起動してください。詳しい手順は README.md を参照してください。
        </p>
      </div>
    </main>
  );
}
