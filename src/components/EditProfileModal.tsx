"use client";

import { useState, type FormEvent } from "react";
import { mutate as globalMutate } from "swr";
import { supabase } from "@/lib/supabase";
import { validateDisplayName, validateEmail } from "@/lib/validation";
import FieldError from "./FieldError";
import Modal from "./Modal";

type Props = {
  userId: string;
  email: string;
  displayName: string;
  onClose: () => void;
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800 focus:border-indigo-500 focus:outline-none";

export default function EditProfileModal({ userId, email, displayName, onClose }: Props) {
  const [name, setName] = useState(displayName);
  const [newEmail, setNewEmail] = useState(email);
  const [errors, setErrors] = useState({ name: "", email: "" });
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setNotice("");
    const next = { name: validateDisplayName(name), email: validateEmail(newEmail) };
    setErrors(next);
    if (next.name || next.email) return;

    setIsSubmitting(true);

    // 表示名は profiles を更新する（コメントの投稿者名にも自動で反映される）
    if (name.trim() !== displayName) {
      const { error } = await supabase!
        .from("profiles")
        .update({ display_name: name.trim() })
        .eq("id", userId);
      if (error) {
        setIsSubmitting(false);
        setFormError("保存に失敗しました。もう一度お試しください");
        return;
      }
      await Promise.all([
        globalMutate(["profile", userId]),
        globalMutate(["board", userId]),
      ]);
    }

    // メールアドレスは Supabase Auth のユーザー情報を更新する
    if (newEmail.trim() !== email) {
      const { data, error } = await supabase!.auth.updateUser({ email: newEmail.trim() });
      setIsSubmitting(false);
      if (error) {
        if (error.code === "email_exists") {
          setErrors({ name: "", email: "このメールアドレスは既に登録されています" });
        } else {
          setFormError("メールアドレスの変更に失敗しました。もう一度お試しください");
        }
        return;
      }
      // Supabase の設定によっては確認メールのリンクを開くまで変更が保留される
      if (data.user?.new_email) {
        setNotice(
          `確認メールを ${data.user.new_email} に送信しました。メール内のリンクを開くと変更が完了します`,
        );
        return;
      }
    }

    setIsSubmitting(false);
    onClose();
  }

  return (
    <Modal titleId="edit-profile-title" onClose={onClose}>
      <h2 id="edit-profile-title" className="mb-4 text-lg font-bold text-slate-800">
        プロフィール編集
      </h2>

      {(formError || notice) && (
        <p
          role="alert"
          className={`mb-4 rounded-lg px-3 py-2 text-sm ${
            formError ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {formError || notice}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="profile-name" className="mb-1 block text-sm font-medium text-slate-700">
            表示名
          </label>
          <input
            id="profile-name"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby="profile-name-error"
            className={inputClass}
          />
          <FieldError id="profile-name-error" message={errors.name} />
        </div>
        <div>
          <label htmlFor="profile-email" className="mb-1 block text-sm font-medium text-slate-700">
            メールアドレス
          </label>
          <input
            id="profile-email"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby="profile-email-error"
            className={inputClass}
          />
          <FieldError id="profile-email-error" message={errors.email} />
        </div>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-200 bg-white py-2.5 font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            {notice ? "閉じる" : "キャンセル"}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 rounded-lg bg-indigo-600 py-2.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "保存中..." : "保存する"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
