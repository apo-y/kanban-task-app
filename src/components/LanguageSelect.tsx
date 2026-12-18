"use client";

import { LOCALES, useI18n, type Locale } from "@/lib/i18n";

/** 表示言語（日本語・英語・中国語・韓国語）を切り替えるプルダウン */
export default function LanguageSelect({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <label
      className={`relative inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-100 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 ${className}`}
      title={t("language.label")}
    >
      {/* 地球儀のアイコン */}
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
        className="pointer-events-none absolute left-2.5"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <span className="sr-only">{t("language.label")}</span>
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className="h-full cursor-pointer appearance-none rounded-lg bg-transparent pl-8 pr-7 font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 [&>option]:bg-white [&>option]:text-slate-800 dark:[&>option]:bg-slate-800 dark:[&>option]:text-slate-100"
      >
        {LOCALES.map((l) => (
          <option key={l.value} value={l.value} lang={l.value}>
            {l.label}
          </option>
        ))}
      </select>
      {/* 下向き矢印 */}
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="pointer-events-none absolute right-2"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}
