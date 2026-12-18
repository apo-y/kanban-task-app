"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { markOAuthPending } from "@/lib/useAuth";
import {
  PASSWORD_RULE_MESSAGE,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from "@/lib/validation";
import FieldError from "./FieldError";
import ThemeToggle from "./ThemeToggle";
import PasswordChecklist from "./PasswordChecklist";
import LanguageSelect from "./LanguageSelect";
import { msg, useI18n, type Msg } from "@/lib/i18n";

type Props = {
  notice?: Msg;
};

type Mode = "login" | "signup" | "forgot";

type Errors = { displayName?: Msg | null; email?: Msg | null; password?: Msg | null };

const inputClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none";

export default function LoginScreen({ notice }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<Msg | null>(null);
  const { t } = useI18n();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // 再登録用メールを送信済みの場合に表示する案内
  const [sentMessage, setSentMessage] = useState<Msg | null>(null);

  function switchMode(next: Mode) {
    setMode(next);
    setErrors({});
    setFormError(null);
    setSentMessage(null);
  }

  // 「Googleでサインイン」: Google の画面へ移動し、認証後にこのアプリへ戻る。
  // 戻ったときに URL のコードを Supabase がセッションに交換し、SIGNED_IN でボード画面に切り替わる。
  // 初めての場合はアカウントが自動で作成される（新規登録とログインは同じボタン）
  async function handleGoogle() {
    setFormError(null);
    setSentMessage(null);
    setIsSubmitting(true);
    markOAuthPending();
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        // 複数の Google アカウントを使い分けられるよう、毎回アカウントを選ばせる
        queryParams: { prompt: "select_account" },
      },
    });
    // 成功時はページが Google へ移動するため、ここに来るのは失敗時のみ
    if (error) {
      setIsSubmitting(false);
      setFormError(msg("login.googleError"));
    }
  }

  // 「パスワードを忘れた方へ」: パスワード再登録用のリンクをメールで送る
  async function handleForgot(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSentMessage(null);
    const next: Errors = { email: validateEmail(email) };
    setErrors(next);
    if (next.email) return;

    setIsSubmitting(true);
    // リンクを開くとこのアプリに戻り、PASSWORD_RECOVERY イベントで再登録画面を表示する
    const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    setIsSubmitting(false);

    if (error) {
      setFormError(
        msg(error.status === 429 ? "login.mailLimit" : "login.mailError"),
      );
      return;
    }
    // 登録の有無が分からないよう、未登録のアドレスでも同じ案内を出す
    setSentMessage(msg("login.mailSent"));
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next: Errors = {
      email: validateEmail(email),
      password: password ? null : msg("validation.passwordRequired"),
    };
    setErrors(next);
    if (next.email || next.password) return;

    setIsSubmitting(true);
    const { error } = await supabase!.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setIsSubmitting(false);

    if (error) {
      // どちらが誤っているかは示さない（4.4）
      setFormError(
        msg(error.status === 400 ? "login.invalidCredentials" : "login.loginError"),
      );
    }
    // 成功時は useAuth が SIGNED_IN を受け取り、ボード画面に切り替わる
  }

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next: Errors = {
      displayName: validateDisplayName(displayName),
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(next);
    if (next.displayName || next.email || next.password) return;

    setIsSubmitting(true);
    // 表示名は user_metadata に渡し、DB トリガーが profiles を作成する
    const { data, error } = await supabase!.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayName.trim() } },
    });
    setIsSubmitting(false);

    if (error) {
      if (error.code === "user_already_exists" || error.code === "email_exists") {
        setErrors({ email: msg("validation.emailExists") });
      } else if (error.code === "weak_password") {
        setErrors({ password: PASSWORD_RULE_MESSAGE });
      } else {
        setFormError(msg("login.signupError"));
      }
      return;
    }

    // メール確認がオンの場合はセッションが返らない（本アプリはオフ前提）
    if (!data.session) {
      setFormError(msg("login.noSession"));
    }
  }

  return (
    <main className="relative flex flex-1 items-center justify-center bg-white dark:bg-slate-950 p-6">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSelect />
        <ThemeToggle />
      </div>
      <div className="mt-12 w-full max-w-sm rounded-2xl sm:mt-0 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <h1 className="mb-1 text-center text-2xl font-bold text-slate-800 dark:text-slate-100">
          {t("app.title")}
        </h1>
        <p className="mb-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {t(
            mode === "login"
              ? "login.promptLogin"
              : mode === "signup"
                ? "login.promptSignup"
                : "login.forgotTitle",
          )}
        </p>

        {mode !== "forgot" && (
        <div
          className="mb-6 flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-1 text-sm font-medium"
          role="tablist"
        >
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`flex-1 rounded-md py-2 transition ${
                mode === m ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {t(m === "login" ? "login.tabLogin" : "login.tabSignup")}
            </button>
          ))}
        </div>
        )}

        {mode === "forgot" && !sentMessage && (
          <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t("login.forgotIntro")}
          </p>
        )}

        {sentMessage && (
          <p role="status" className="mb-4 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2 text-sm leading-relaxed text-emerald-700 dark:text-emerald-300">
            {t(sentMessage)}
          </p>
        )}

        {(formError || notice) && (
          <p
            role="alert"
            className={`mb-4 rounded-lg px-3 py-2 text-sm ${
              formError ? "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400" : "bg-amber-50 dark:bg-amber-500/10 text-amber-800"
            }`}
          >
            {t((formError ?? notice)!)}
          </p>
        )}

        {mode !== "forgot" && (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 py-2.5 font-medium text-slate-700 dark:text-slate-200 transition hover:bg-slate-50 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <GoogleLogo />
              {t("login.google")}
            </button>
            <div className="my-5 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500" aria-hidden="true">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              {t("login.or")}
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
          </>
        )}

        <form
          onSubmit={
            mode === "login" ? handleLogin : mode === "signup" ? handleSignup : handleForgot
          }
          className="space-y-4"
          noValidate
        >
          {mode === "signup" && (
            <div>
              <label htmlFor="display-name" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t("login.displayName")}
              </label>
              <input
                id="display-name"
                type="text"
                autoComplete="nickname"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t("login.displayNamePlaceholder")}
                aria-invalid={Boolean(errors.displayName)}
                aria-describedby="display-name-error"
                className={inputClass}
              />
              <FieldError id="display-name-error" message={errors.displayName} />
            </div>
          )}
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("login.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="taro@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby="email-error"
              className={inputClass}
            />
            <FieldError id="email-error" message={errors.email} />
          </div>
          {mode !== "forgot" && (
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t("login.password")}
            </label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                mode === "signup" ? "password-rules password-error" : "password-error"
              }
              className={inputClass}
            />
            <FieldError id="password-error" message={errors.password} />
            {mode === "signup" && (
              <PasswordChecklist id="password-rules" password={password} />
            )}
            {mode === "login" && (
              <div className="mt-2 text-right">
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-sm text-indigo-600 dark:text-indigo-400 underline-offset-2 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline"
                >
                  {t("login.forgotTitle")}
                </button>
              </div>
            )}
          </div>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t(
              mode === "login"
                ? isSubmitting
                  ? "login.loggingIn"
                  : "login.submitLogin"
                : mode === "signup"
                  ? isSubmitting
                    ? "login.signingUp"
                    : "login.submitSignup"
                  : isSubmitting
                    ? "login.sending"
                    : sentMessage
                      ? "login.resendMail"
                      : "login.sendResetMail",
            )}
          </button>
          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="w-full text-center text-sm text-slate-500 dark:text-slate-400 underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200 hover:underline"
            >
              {t("login.backToLogin")}
            </button>
          )}
        </form>
      </div>
    </main>
  );
}

// Google のブランドガイドラインに沿った「G」ロゴ
function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
