"use client";

import { useState } from "react";
import Link from "next/link";
import DeleteAccountModal from "./DeleteAccountModal";

type Props = {
  email: string;
  displayName: string;
  onLogout: () => void;
};

const buttonClass =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 sm:px-4";

export default function Header({ email, displayName, onLogout }: Props) {
  const [isDeleting, setIsDeleting] = useState(false);

  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:px-6">
      <div>
        <h1 className="text-lg font-bold text-slate-800">看板ボード風タスク管理</h1>
        <p className="text-sm text-slate-500">
          {displayName ? `ようこそ、${displayName}さん` : " "}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/account" className={buttonClass}>
          アカウント情報
        </Link>
        <button type="button" onClick={onLogout} className={buttonClass}>
          ログアウト
        </button>
        <button
          type="button"
          onClick={() => setIsDeleting(true)}
          className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 transition hover:border-red-300 hover:bg-red-50 sm:px-4"
        >
          退会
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
