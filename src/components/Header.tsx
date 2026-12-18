"use client";

import { useState } from "react";
import Link from "next/link";
import DeleteAccountModal from "./DeleteAccountModal";
import ThemeToggle from "./ThemeToggle";
import LanguageSelect from "./LanguageSelect";
import { useI18n } from "@/lib/i18n";

type Props = {
  email: string;
  displayName: string;
  onLogout: () => void;
};

const buttonClass =
  "rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 sm:px-4";

export default function Header({ email, displayName, onLogout }: Props) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 px-4 py-4 backdrop-blur sm:px-6">
      <div>
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">{t("app.title")}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {displayName ? t("header.welcome", { name: displayName }) : " "}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <LanguageSelect />
        <ThemeToggle />
        <Link href="/account" className={buttonClass}>
          {t("header.account")}
        </Link>
        <button type="button" onClick={onLogout} className={buttonClass}>
          {t("header.logout")}
        </button>
        <button
          type="button"
          onClick={() => setIsDeleting(true)}
          className="rounded-lg border border-red-200 dark:border-red-500/40 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 transition hover:border-red-300 dark:hover:border-red-500/60 hover:bg-red-50 dark:hover:bg-red-500/10 sm:px-4"
        >
          {t("header.deleteAccount")}
        </button>
      </div>

      {isDeleting && (
        <DeleteAccountModal
          email={email}
          displayName={displayName}
          onClose={() => setIsDeleting(false)}
          onDeleted={() => {
            setIsDeleting(false);
            onLogout();
          }}
        />
      )}
    </header>
  );
}
