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
import { msg, useI18n, type Msg } from "@/lib/i18n";

type Props = {
  userId: string;
  email: string;
  displayName: string;
  hasPassword: boolean;
};

type Message = { kind: "ok" | "error"; text: Msg } | null;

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
  const { t } = useI18n();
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
          {t(message.text)}
        </p>
      )}
      {children}
    </section>
  );
}

export default function AccountSettings({ userId, email, displayName, hasPassword }: Props) {
  const { t } = useI18n();
  return (
    <>
      <NameSection userId={userId} displayName={displayName} />
      <EmailSection email={email} />
      {hasPassword ? (
        <PasswordSection />
      ) : (
        <Section title={t("login.password")} message={null}>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t("account.googleOnly")}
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
  const [error, setError] = useState<Msg | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useI18n();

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
      setMessage({ kind: "error", text: msg("common.saveError") });
      return;
    }
    await Promise.all([globalMutate(["profile", userId]), globalMutate(["board", userId])]);
    setIsSubmitting(false);
    setEdited(null);
    setMessage({ kind: "ok", text: msg("account.nameSaved") });
  }

  return (
    <Section title={t("login.displayName")} message={message}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="account-name" className={labelClass}>
            {t("login.displayName")}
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
          {t(isSubmitting ? "common.saving" : "account.saveName")}
        </button>
      </form>
    </Section>
  );
}

// ---- メールアドレス ----
function EmailSection({ email }: { email: string }) {
  const [edited, setEdited] = useState<string | null>(null);
  const value = edited ?? email;
  const [error, setError] = useState<Msg | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useI18n();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const err = validateEmail(value);
    setError(err);
    if (err) return;
    if (value.trim() === email) {
      setMessage({ kind: "error", text: msg("account.sameEmail") });
      return;
    }

    setIsSubmitting(true);
    const { data, error: authError } = await supabase!.auth.updateUser({ email: value.trim() });
    setIsSubmitting(false);
    if (authError) {
      if (authError.code === "email_exists") {
        setError(msg("validation.emailExists"));
      } else {
        setMessage({ kind: "error", text: msg("account.emailError") });
      }
      return;
    }
    // Supabase の設定によっては確認メールのリンクを開くまで変更が保留される
    if (data.user?.new_email) {
      setMessage({
        kind: "ok",
        text: msg("account.emailConfirmSent", { email: data.user.new_email }),
      });
    } else {
      setEdited(null);
      setMessage({ kind: "ok", text: msg("account.emailChanged") });
    }
  }

  return (
    <Section title={t("login.email")} message={message}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="account-email" className={labelClass}>
            {t("login.email")}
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
          {t(isSubmitting ? "common.saving" : "account.saveEmail")}
        </button>
      </form>
    </Section>
  );
}

// ---- パスワード ----
type PasswordErrors = { current: Msg | null; password: Msg | null; confirm: Msg | null };
const NO_PASSWORD_ERRORS: PasswordErrors = { current: null, password: null, confirm: null };

function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<PasswordErrors>(NO_PASSWORD_ERRORS);
  const [message, setMessage] = useState<Message>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useI18n();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const next: PasswordErrors = {
      current: current ? null : msg("validation.currentRequired"),
      password: validatePassword(password),
      confirm: confirm === password ? null : msg("validation.passwordMismatch"),
    };
    setErrors(next);
    if (next.current || next.password || next.confirm) return;

    setIsSubmitting(true);
    // 現在のパスワードは Supabase 側（パスワード更新時に現在のパスワードを必須にする設定）で検証される
    const { error } = await supabase!.auth.updateUser({ password, current_password: current });
    setIsSubmitting(false);
    if (error) {
      if (error.code === "current_password_mismatch" || error.code === "invalid_credentials") {
        setErrors({ ...NO_PASSWORD_ERRORS, current: msg("validation.currentWrong") });
      } else if (error.code === "same_password") {
        setErrors({ ...NO_PASSWORD_ERRORS, password: msg("validation.samePassword") });
      } else if (error.code === "weak_password") {
        setErrors({ ...NO_PASSWORD_ERRORS, password: PASSWORD_RULE_MESSAGE });
      } else {
        setMessage({ kind: "error", text: msg("account.passwordError") });
      }
      return;
    }
    setCurrent("");
    setPassword("");
    setConfirm("");
    setMessage({ kind: "ok", text: msg("account.passwordChanged") });
  }

  return (
    <Section title={t("login.password")} message={message}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="account-current" className={labelClass}>
            {t("account.currentPassword")}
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
            {t("reset.newPassword")}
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
            {t("reset.confirmPassword")}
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
          {t(isSubmitting ? "account.changing" : "account.changePassword")}
        </button>
      </form>
    </Section>
  );
}
