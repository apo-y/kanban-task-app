"use client";

import { useI18n, type Msg } from "@/lib/i18n";

// 入力欄の直下に表示するエラーメッセージ（要件定義書 4.7）
export default function FieldError({ id, message }: { id: string; message?: Msg | null }) {
  const { t } = useI18n();
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
      {t(message)}
    </p>
  );
}
