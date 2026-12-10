"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { mutate as globalMutate } from "swr";
import { supabase } from "@/lib/supabase";
import {
  PASSWORD_RULE_MESSAGE,
  validateDisplayName,
  validateEmail,
  validatePassword,
} from "@/lib/validation";
import FieldError from "./FieldError";
import PasswordChecklist from "./PasswordChecklist";

type Props = {
  userId: string;
  email: string;
  displayName: string;
  hasPassword: boolean;
};

type Message = { kind: "ok" | "error"; text: string } | null;

const inputClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none";
const labelClass = "mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200";
const submitClass =
  "w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

function Section({
  title,
  message,
  children,
}: {
  title: string;
  message: Message;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm">
      <h2 className="mb-4 text-base font-bold text-slate-800 dark:text-slate-100">{title}</h2>
      {message && (
        <p
          role="alert"
          className={`mb-4 rounded-lg px-3 py-2 text-sm ${
            message.kind === "error" ? "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400" : "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {message.text}
        </p>
      )}
      {children}
    </section>
  );
}

export default function AccountSettings({ userId, email, displayName, hasPassword }: Props) {
  return (
    <>
      <NameSection userId={userId} displayName={displayName} />
      <EmailSection email={email} />
      {hasPassword ? (
        <PasswordSection />
      ) : (
        <Section title="パスワード" message={null}>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Googleでサインインしているため、パスワードは設定されていません。ログインには「Googleでサインイン」をお使いください。
          </p>
        </Section>
      )}
    </>
  );
}

// ---- 表示名 ----
function NameSection({ userId, displayName }: { userId: string; displayName: string }) {
  // 表示名は非同期で読み込まれるため、未編集の間は最新の値に追従させる
  const [edited, setEdited] = useState<string | null>(null);
  const name = edited ?? displayName;
  const [error, setError] = useState("");
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const err = validateDisplayName(name);
    setError(err);
    if (err) return;

    setIsSubmitting(true);
    // profiles を更新する（コメントの投稿者名にも自動で反映される）
    const { error: dbError } = await supabase!
      .from("profiles")
      .update({ display_name: name.trim() })
      .eq("id", userId);
    if (dbError) {
      setIsSubmitting(false);
      setMessage({ kind: "error", text: "保存に失敗しました。もう一度お試しください" });
      return;
    }
    await Promise.all([globalMutate(["profile", userId]), globalMutate(["board", userId])]);
    setIsSubmitting(false);
    setEdited(null);
    setMessage({ kind: "ok", text: "表示名を変更しました" });
  }

  return (
    <Section title="表示名" message={message}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="account-name" className={labelClass}>
            表示名
          </label>
          <input
            id="account-name"
            type="text"
            value={name}
            onChange={(e) => setEdited(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby="account-name-error"
            className={inputClass}
          />
          <FieldError id="account-name-error" message={error} />
        </div>
        <button type="submit" disabled={isSubmitting} className={submitClass}>
          {isSubmitting ? "保存中..." : "表示名を保存"}
        </button>
      </form>
    </Section>
  );
}

// ---- メールアドレス ----
function EmailSection({ email }: { email: string }) {
  const [edited, setEdited] = useState<string | null>(null);
  const value = edited ?? email;
  const [error, setError] = useState("");
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const err = validateEmail(value);
    setError(err);
    if (err) return;
    if (value.trim() === email) {
      setMessage({ kind: "error", text: "現在と同じメールアドレスです" });
      return;
    }

    setIsSubmitting(true);
    const { data, error: authError } = await supabase!.auth.updateUser({ email: value.trim() });
    setIsSubmitting(false);
    if (authError) {
      if (authError.code === "email_exists") {
        setError("このメールアドレスは既に登録されています");
      } else {
        setMessage({
          kind: "error",
          text: "メールアドレスの変更に失敗しました。もう一度お試しください",
        });
      }
      return;
    }
    // Supabase の設定によっては確認メールのリンクを開くまで変更が保留される
    if (data.user?.new_email) {
      setMessage({
        kind: "ok",
        text: `確認メールを ${data.user.new_email} に送信しました。メール内のリンクを開くと変更が完了します`,
      });
    } else {
      setEdited(null);
      setMessage({ kind: "ok", text: "メールアドレスを変更しました" });
    }
  }

  return (
    <Section title="メールアドレス" message={message}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="account-email" className={labelClass}>
            メールアドレス
          </label>
          <input
            id="account-email"
            type="email"
            autoComplete="email"
            value={value}
            onChange={(e) => setEdited(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby="account-email-error"
            className={inputClass}
          />
          <FieldError id="account-email-error" message={error} />
        </div>
        <button type="submit" disabled={isSubmitting} className={submitClass}>
          {isSubmitting ? "保存中..." : "メールアドレスを保存"}
        </button>
      </form>
    </Section>
  );
}

// ---- パスワード ----
function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({ current: "", password: "", confirm: "" });
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const next = {
      current: current ? "" : "現在のパスワードを入力してください",
      password: validatePassword(password),
      confirm: confirm === password ? "" : "確認用のパスワードが一致しません",
    };
    setErrors(next);
    if (next.current || next.password || next.confirm) return;

    setIsSubmitting(true);
    // 現在のパスワードは Supabase 側（パスワード更新時に現在のパスワードを必須にする設定）で検証される
    const { error } = await supabase!.auth.updateUser({ password, current_password: current });
    setIsSubmitting(false);
    if (error) {
      if (error.code === "current_password_mismatch" || error.code === "invalid_credentials") {
        setErrors({ current: "現在のパスワードが正しくありません", password: "", confirm: "" });
      } else if (error.code === "same_password") {
        setErrors({ current: "", password: "以前と異なるパスワードを入力してください", confirm: "" });
      } else if (error.code === "weak_password") {
        setErrors({ current: "", password: PASSWORD_RULE_MESSAGE, confirm: "" });
      } else {
        setMessage({
          kind: "error",
          text: "パスワードを変更できませんでした。時間をおいてもう一度お試しください",
        });
      }
      return;
    }
    setCurrent("");
    setPassword("");
    setConfirm("");
    setMessage({
      kind: "ok",
      text: "パスワードを変更しました。次回から新しいパスワードでログインしてください",
    });
  }

  return (
    <Section title="パスワード" message={message}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="account-current" className={labelClass}>
            現在のパスワード
          </label>
          <input
            id="account-current"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            aria-invalid={Boolean(errors.current)}
            aria-describedby="account-current-error"
            className={inputClass}
          />
          <FieldError id="account-current-error" message={errors.current} />
        </div>
        <div>
          <label htmlFor="account-password" className={labelClass}>
            新しいパスワード
          </label>
          <input
            id="account-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby="account-password-rules account-password-error"
            className={inputClass}
          />
          <FieldError id="account-password-error" message={errors.password} />
          <PasswordChecklist id="account-password-rules" password={password} />
        </div>
        <div>
          <label htmlFor="account-confirm" className={labelClass}>
            新しいパスワード（確認用）
          </label>
          <input
            id="account-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={Boolean(errors.confirm)}
            aria-describedby="account-confirm-error"
            className={inputClass}
          />
          <FieldError id="account-confirm-error" message={errors.confirm} />
        </div>
        <button type="submit" disabled={isSubmitting} className={submitClass}>
          {isSubmitting ? "変更中..." : "パスワードを変更"}
        </button>
      </form>
    </Section>
  );
}
