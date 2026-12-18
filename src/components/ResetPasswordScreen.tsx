"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import {
  PASSWORD_RULE_MESSAGE,
  validatePassword,
} from "@/lib/validation";
import FieldError from "./FieldError";
import PasswordChecklist from "./PasswordChecklist";
import ThemeToggle from "./ThemeToggle";
import LanguageSelect from "./LanguageSelect";
import { msg, useI18n, type Msg } from "@/lib/i18n";

type Props = {
  email: string;
  onDone: () => void;
  onCancel: () => void;
};

type Errors = { password?: Msg | null; confirm?: Msg | null };

const inputClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-800 dark:text-slate-100 focus:border-indigo-500 focus:outline-none";

// 「パスワードを忘れた方へ」のメール内リンクから戻ったときに表示する、
// 新しいパスワードの登録画面
export default function ResetPasswordScreen({ email, onDone, onCancel }: Props) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<Msg | null>(null);
  const { t } = useI18n();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next: Errors = {
      password: validatePassword(password),
      confirm: confirm === password ? null : msg("validation.passwordMismatch"),
    };
    setErrors(next);
    if (next.password || next.confirm) return;

    setIsSubmitting(true);
    const { error } = await supabase!.auth.updateUser({ password });
    setIsSubmitting(false);

    if (error) {
      if (error.code === "same_password") {
        setErrors({ password: msg("validation.samePassword") });
      } else if (error.code === "weak_password") {
        setErrors({ password: PASSWORD_RULE_MESSAGE });
      } else {
        setFormError(msg("reset.error"));
      }
      return;
    }
    setIsDone(true);
  }

  return (
    <main className="relative flex flex-1 items-center justify-center bg-white dark:bg-slate-950 p-6">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSelect />
        <ThemeToggle />
      </div>
      <div className="mt-12 w-full max-w-sm rounded-2xl sm:mt-0 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 shadow-sm">
        <h1 className="mb-1 text-center text-2xl font-bold text-slate-800 dark:text-slate-100">
          {t("reset.title")}
        </h1>

        {isDone ? (
          <>
            <p
              role="status"
              className="mt-6 mb-6 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300"
            >
              {t("reset.done")}
            </p>
            <button
              type="button"
              onClick={onDone}
              className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700"
            >
              {t("reset.toBoard")}
            </button>
          </>
        ) : (
          <>
            <p className="mb-6 text-center text-sm text-slate-500 dark:text-slate-400">
              {email && (
                <>
                  <span className="font-medium text-slate-700 dark:text-slate-200">{email}</span>
                  <br />
                </>
              )}
              {t("reset.prompt")}
            </p>

            {formError && (
              <p role="alert" className="mb-4 rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
                {t(formError)}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="new-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t("reset.newPassword")}
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby="new-password-rules new-password-error"
                  className={inputClass}
                />
                <FieldError id="new-password-error" message={errors.password} />
                <PasswordChecklist id="new-password-rules" password={password} />
              </div>
              <div>
                <label htmlFor="confirm-password" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t("reset.confirmPassword")}
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  aria-invalid={Boolean(errors.confirm)}
                  aria-describedby="confirm-password-error"
                  className={inputClass}
                />
                <FieldError id="confirm-password-error" message={errors.confirm} />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t(isSubmitting ? "login.signingUp" : "reset.submit")}
              </button>
              <button
                type="button"
                onClick={onCancel}
                disabled={isSubmitting}
                className="w-full text-center text-sm text-slate-500 dark:text-slate-400 underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200 hover:underline disabled:opacity-50"
              >
                {t("reset.cancel")}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
