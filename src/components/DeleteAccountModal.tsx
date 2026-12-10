"use client";

import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import Modal from "./Modal";

type Props = {
  email: string;
  displayName: string;
  onClose: () => void;
  onDeleted: () => void;
};

export default function DeleteAccountModal({ email, displayName, onClose, onDeleted }: Props) {
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const canDelete = displayName !== "" && confirmText === displayName && !isDeleting;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canDelete) return;
    setError("");

    setIsDeleting(true);
    // DB 関数 delete_my_account() が auth.users の自分の行を削除する。
    // profiles → tasks → comments は on delete cascade で連鎖削除される
    const { error } = await supabase!.rpc("delete_my_account");
    setIsDeleting(false);

    if (error) {
      setError("退会に失敗しました。もう一度お試しください");
      return;
    }
    onDeleted();
  }

  return (
    <Modal titleId="delete-account-title" onClose={onClose} closable={!isDeleting}>
      <h2 id="delete-account-title" className="mb-3 text-lg font-bold text-red-600 dark:text-red-400">
        退会
      </h2>

      <div className="mb-4 space-y-2 rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-3 text-sm leading-relaxed text-red-700 dark:text-red-300">
        <p>
          アカウント「{displayName}（{email}）」を削除します。
        </p>
        <p>あなたのタスクとコメントもすべて削除されます。この操作は取り消せません。</p>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="delete-confirm" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
            確認のため、表示名「{displayName}」を入力してください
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
            キャンセル
          </button>
          <button
            type="submit"
            disabled={!canDelete}
            className="flex-1 rounded-lg bg-red-600 py-2.5 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? "削除中..." : "退会する"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
