"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Props = {
  titleId: string;
  onClose: () => void;
  closable?: boolean;
  children: ReactNode;
};

// ヘッダー（sticky + backdrop-blur）の内側に描画すると、fixed の基準が
// ヘッダーになり画面全体に表示されないため、body 直下にポータルで描画する
export default function Modal({ titleId, onClose, closable = true, children }: Props) {
  // 表示中は Esc で閉じ、背面のスクロールを止める
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && closable) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, closable]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 dark:bg-black/60 p-6 backdrop-blur-sm"
      onClick={() => closable && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
