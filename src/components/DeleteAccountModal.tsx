"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import Modal from "./Modal";
import { msg, useI18n, type Msg } from "@/lib/i18n";

type Props = {
  email: string;
  displayName: string;
  onClose: () => void;
  onDeleted: () => void;
};

export default function DeleteAccountModal({ email, displayName, onClose, onDeleted }: Props) {
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<Msg | null>(null);
  const { t } = useI18n();
  const [isDeleting, setIsDeleting] = useState(false);

  const canDelete = displayName !== "" && confirmText === displayName && !isDeleting;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canDelete) return;
    setError(null);

    setIsDeleting(true);
    // DB 関数 delete_my_account() が auth.users の自分の行を削除する。
    // profiles → tasks → comments は on delete cascade で連鎖削除される
    const { error } = await supabase!.rpc("delete_my_account");
    setIsDeleting(false);

    if (error) {
      setError(msg("delete.error"));
      return;
    }
    onDeleted();
  }

  return (
    <Modal titleId="delete-account-title" onClose={onClose} closable={!isDeleting}>
      <h2 id="delete-account-title" className="mb-3 text-lg font-bold text-red-600 dark:text-red-400">
        {t("header.deleteAccount")}
      </h2>

      <div className="mb-4 space-y-2 rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-3 text-sm leading-relaxed text-red-700 dark:text-red-300">
        <p>{t("delete.target", { name: displayName, email })}</p>
        <p>{t("delete.warning")}</p>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {t(error)}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="delete-confirm" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            {t("delete.confirmLabel", { name: displayName })}
          </label>
          <input
            id="delete-confirm"
            type="text"
            autoFocus
            autoComplete="off"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-800 dark:text-slate-100 focus:border-red-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 font-semibold text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={!canDelete}
            className="flex-1 rounded-lg bg-red-600 py-2.5 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t(isDeleting ? "delete.deleting" : "delete.submit")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
