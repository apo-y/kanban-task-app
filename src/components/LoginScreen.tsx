"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
} from "@/lib/validation";
import FieldError from "./FieldError";

type Props = {
  notice?: string;
};

type Errors = { displayName?: string; email?: string; password?: string };

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-indigo-500 focus:outline-none";

export default function LoginScreen({ notice }: Props) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function switchMode(next: "login" | "signup") {
    setMode(next);
    setErrors({});
    setFormError("");
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const next: Errors = {
      email: validateEmail(email),
      password: password ? "" : "パスワードを入力してください",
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
        error.status === 400
          ? "メールアドレスまたはパスワードが正しくありません"
          : "ログインに失敗しました。時間をおいてもう一度お試しください",
      );
    }
    // 成功時は useAuth が SIGNED_IN を受け取り、ボード画面に切り替わる
  }

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    setFormError("");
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
        setErrors({ email: "このメールアドレスは既に登録されています" });
      } else if (error.code === "weak_password") {
        setErrors({ password: "パスワードは8文字以上で入力してください" });
      } else {
        setFormError("登録に失敗しました。時間をおいてもう一度お試しください");
      }
      return;
    }

    // メール確認がオンの場合はセッションが返らない（本アプリはオフ前提）
    if (!data.session) {
      setFormError(
        "登録しましたが自動ログインできませんでした。Supabase の「Confirm email」がオフになっているか確認してください",
      );
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-white p-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-center text-2xl font-bold text-slate-800">
          看板ボード風タスク管理
        </h1>
        <p className="mb-6 text-center text-sm text-slate-500">
          {mode === "login" ? "ログインしてください" : "新規登録してください"}
        </p>

        <div
          className="mb-6 flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-sm font-medium"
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
                mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              {m === "login" ? "ログイン" : "新規登録"}
            </button>
          ))}
        </div>

        {(formError || notice) && (
          <p
            role="alert"
            className={`mb-4 rounded-lg px-3 py-2 text-sm ${
              formError ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-800"
            }`}
          >
            {formError || notice}
          </p>
        )}

        <form
          onSubmit={mode === "login" ? handleLogin : handleSignup}
          className="space-y-4"
          noValidate
        >
          {mode === "signup" && (
            <div>
              <label htmlFor="display-name" className="mb-1 block text-sm font-medium text-slate-700">
                表示名
              </label>
              <input
                id="display-name"
                type="text"
                autoComplete="nickname"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="山田太郎"
                aria-invalid={Boolean(errors.displayName)}
                aria-describedby="display-name-error"
                className={inputClass}
              />
              <FieldError id="display-name-error" message={errors.displayName ?? ""} />
            </div>
          )}
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
              メールアドレス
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
            <FieldError id="email-error" message={errors.email ?? ""} />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
              パスワード{mode === "signup" && "（8文字以上）"}
            </label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby="password-error"
              className={inputClass}
            />
            <FieldError id="password-error" message={errors.password ?? ""} />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mode === "login"
              ? isSubmitting
                ? "ログイン中..."
                : "ログイン"
              : isSubmitting
                ? "登録中..."
                : "登録してログイン"}
          </button>
        </form>
      </div>
    </main>
  );
}
