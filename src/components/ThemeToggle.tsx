"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { useI18n, type MessageKey } from "@/lib/i18n";

const OPTIONS: { value: ThemePreference; label: MessageKey; icon: ReactNode }[] = [
  {
    value: "light",
    label: "theme.light",
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </>
    ),
  },
  {
    value: "dark",
    label: "theme.dark",
    icon: <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" />,
  },
  {
    value: "system",
    label: "theme.system",
    icon: (
      <>
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
  },
];

/** ライト／ダーク／システムの3択で表示テーマを切り替えるセグメントコントロール */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const { preference, setPreference } = useTheme();
  const { t } = useI18n();

  // ラジオボタンと同じく、左右の矢印キーで選択を移動できるようにする
  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const index = OPTIONS.findIndex((o) => o.value === preference);
    const next = OPTIONS[(index + step + OPTIONS.length) % OPTIONS.length];
    setPreference(next.value);
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={t("theme.label")}
      onKeyDown={handleKeyDown}
      className={`inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800 ${className}`}
    >
      {OPTIONS.map((option) => {
        const selected = preference === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={t(option.label)}
            title={t(option.label)}
            data-value={option.value}
            tabIndex={selected ? 0 : -1}
            onClick={() => setPreference(option.value)}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 ${
              selected
                ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-600 dark:text-indigo-300"
                : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {option.icon}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
