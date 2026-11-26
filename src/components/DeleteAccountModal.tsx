"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { mutate as globalMutate } from "swr";
import { supabase } from "@/lib/supabase";
import type { User } from "@/lib/types";

type Props = {
  user: User;
  onClose: () => void;
  onDeleted: () => void;
};

export default function DeleteAccountModal({ user, onClose, onDeleted }: Props) {
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const canDelete = confirmText === user.name && !isDeleting;

  // ポップアップ表示中は Esc で閉じ、背面のスクロールを止める
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isDeleting) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, isDeleting]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canDelete) return;
    setError("");

    setIsDeleting(true);
    // tasks.user_id / comments.author_id / comments.task_id は
    // on delete cascade のため、users の行を消すと関連データも削除される
    // 他のタブなどで既に削除済み（0件削除）の場合もエラーにはならず、
    // そのままログアウトさせて整合を取る
    const { error } = await supabase!.from("users").delete().eq("id", user.id);
    setIsDeleting(false);

    if (error) {
      setError("削除に失敗しました: " + error.message);
      return;
    }

    // ログイン画面はこの時点で未表示のため再取得だけでは古い一覧が残ることがある。
    // キャッシュから直接取り除いておく
    await globalMutate<User[]>(
      "users",
      (current) => current?.filter((u) => u.id !== user.id),
      { revalidate: false },
    );
    onDeleted();
  }

  // ヘッダー（sticky + backdrop-blur）の内側に描画すると、fixed の基準が
  // ヘッダーになり画面全体に表示されないため、body 直下にポータルで描画する
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-6 backdrop-blur-sm"
      onClick={() => !isDeleting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="delete-account-title"
          className="mb-3 text-lg font-bold text-red-600"
        >
          アカウント削除
        </h2>

        <div className="mb-4 space-y-2 rounded-lg bg-red-50 px-3 py-3 text-sm leading-relaxed text-red-700">
          <p>
            アカウント「{user.name}（{user.email}）」を削除します。
          </p>
          <p>
            あなたのタスクと、あなたが書いたコメントもすべて削除されます。この操作は取り消せません。
          </p>
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="delete-confirm"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              確認のため、名前「{user.name}」を入力してください
            </label>
            <input
              id="delete-confirm"
              type="text"
              autoFocus
              autoComplete="off"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-red-500 focus:outline-none"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="flex-1 rounded-lg border border-slate-200 bg-white py-2.5 font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={!canDelete}
              className="flex-1 rounded-lg bg-red-600 py-2.5 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDeleting ? "削除中..." : "削除する"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
