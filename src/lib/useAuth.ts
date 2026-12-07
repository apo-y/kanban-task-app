"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

// ---- パスワード再登録（リカバリー）状態 ----
// メール内のリンクから戻ると、Supabase がリンクのコードをセッションに交換し
// PASSWORD_RECOVERY イベントを発行する。このイベントは React のマウント前に
// 発行されることがあるため、モジュール読み込み時点で購読しておき、
// 再読み込みしても再登録画面が続くよう sessionStorage にも記録する。
const RECOVERY_KEY = "kanban:password-recovery";

function readRecoveryFlag(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_KEY) === "1";
  } catch {
    return false;
  }
}

function writeRecoveryFlag(on: boolean) {
  try {
    if (on) sessionStorage.setItem(RECOVERY_KEY, "1");
    else sessionStorage.removeItem(RECOVERY_KEY);
  } catch {
    // プライベートモード等で使えない場合は画面の状態だけで管理する
  }
}

if (supabase && typeof window !== "undefined") {
  supabase.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") writeRecoveryFlag(true);
    if (event === "SIGNED_OUT") writeRecoveryFlag(false);
  });
}

// ---- Google サインイン（OAuth）状態 ----
// Google の画面へ移動する直前に記録しておき、戻ってきたときに
// エラーがあれば「メールのリンク」ではなく「Google サインイン」の失敗として扱う。
const OAUTH_KEY = "kanban:oauth-pending";

export function markOAuthPending() {
  try {
    sessionStorage.setItem(OAUTH_KEY, "1");
  } catch {
    // 使えない場合はメールのリンクと同じ案内になるだけなので無視する
  }
}

function takeOAuthPending(): boolean {
  try {
    const pending = sessionStorage.getItem(OAUTH_KEY) === "1";
    sessionStorage.removeItem(OAUTH_KEY);
    return pending;
  } catch {
    return false;
  }
}

// URL に認証リンクのパラメータ（コードやエラー）が残っているか。
// 正常に処理された場合は Supabase がコードを URL から取り除く。
const AUTH_URL_PARAMS = ["code", "error", "error_code", "error_description"];

function takeAuthParamsFromUrl(): boolean {
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const found = AUTH_URL_PARAMS.some((k) => url.searchParams.has(k) || hash.has(k));
  if (found) {
    AUTH_URL_PARAMS.forEach((k) => url.searchParams.delete(k));
    url.hash = "";
    window.history.replaceState(window.history.state, "", url.toString());
  }
  return found;
}

// Supabase Auth のログイン状態を購読するフック。
// セッションは @supabase/ssr が Cookie で管理するため、localStorage には保存しない。
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // 自分でログアウトしたのではなくセッションが切れた場合に true
  const [sessionExpired, setSessionExpired] = useState(false);
  // メールのリンクから戻り、新しいパスワードの登録待ちの場合に true
  const [isRecovering, setIsRecovering] = useState(false);
  // メールのリンクが無効・期限切れだった場合に true
  const [linkInvalid, setLinkInvalid] = useState(false);
  // Google サインインがキャンセル・失敗した場合に true
  const [oauthFailed, setOauthFailed] = useState(false);
  const signingOut = useRef(false);

  useEffect(() => {
    if (!supabase) return;

    // URL のリンク処理が終わってから判定する
    supabase.auth.initialize().then(({ error }) => {
      const leftover = takeAuthParamsFromUrl();
      const fromOAuth = takeOAuthPending();
      if (error || leftover) {
        if (fromOAuth) setOauthFailed(true);
        else setLinkInvalid(true);
      }
      // マウント前に PASSWORD_RECOVERY が発行済み、または再読み込みした場合
      if (readRecoveryFlag()) setIsRecovering(true);
    });

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setIsLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        // signOut() を呼んでいないのにログアウトされた ＝ セッション切れ
        setSessionExpired(!signingOut.current);
        signingOut.current = false;
        setIsRecovering(false);
      }
      if (event === "SIGNED_IN") {
        setSessionExpired(false);
        setOauthFailed(false);
      }
      if (event === "PASSWORD_RECOVERY") {
        setSessionExpired(false);
        setLinkInvalid(false);
        setIsRecovering(true);
      }
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    signingOut.current = true;
    setSessionExpired(false);
    writeRecoveryFlag(false);
    setIsRecovering(false);
    await supabase!.auth.signOut();
  }, []);

  // 新しいパスワードの登録が完了したらボード画面に進む
  const finishRecovery = useCallback(() => {
    writeRecoveryFlag(false);
    setIsRecovering(false);
  }, []);

  return {
    user,
    isLoading,
    sessionExpired,
    isRecovering,
    linkInvalid,
    oauthFailed,
    signOut,
    finishRecovery,
  };
}
