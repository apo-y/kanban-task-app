"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { ja, type MessageKey, type Messages } from "./messages/ja";
import { en } from "./messages/en";
import { zh } from "./messages/zh";
import { ko } from "./messages/ko";

export type { MessageKey };

export type Locale = "ja" | "en" | "zh" | "ko";

// 言語の選択肢。名前は、その言語を使う人が読めるよう各言語の表記にする
export const LOCALES: { value: Locale; label: string }[] = [
  { value: "ja", label: "日本語" },
  { value: "en", label: "English" },
  { value: "zh", label: "中文（简体）" },
  { value: "ko", label: "한국어" },
];

const DICTIONARIES: Record<Locale, Messages> = { ja, en, zh, ko };

// 日付の整形（Intl）と <html lang> に使う言語タグ
const LANGUAGE_TAG: Record<Locale, string> = {
  ja: "ja-JP",
  en: "en-US",
  zh: "zh-CN",
  ko: "ko-KR",
};

const DEFAULT_LOCALE: Locale = "ja";
const STORAGE_KEY = "lang";
const CHANGE_EVENT = "langchange";

// ---- 画面に出すメッセージ ----
// エラーなどを state に持つときは、訳した文字列ではなくキー（と差し込む値）で持つ。
// こうすると、表示中に言語を切り替えても、その言語で表示し直される。
export type Params = Record<string, string | number>;
export type Msg = { key: MessageKey; params?: Params };

export function msg(key: MessageKey, params?: Params): Msg {
  return { key, params };
}

function isLocale(value: unknown): value is Locale {
  return value === "ja" || value === "en" || value === "zh" || value === "ko";
}

// 未選択の場合は、ブラウザの言語設定から決める
function detectLocale(): Locale {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

function readLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // ストレージが使えない環境ではブラウザの言語設定に従う
  }
  return detectLocale();
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange); // 別タブでの変更
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function translate(locale: Locale, key: MessageKey | Msg, params?: Params): string {
  const m = typeof key === "string" ? { key, params } : key;
  const template = DICTIONARIES[locale][m.key] ?? ja[m.key] ?? m.key;
  if (!m.params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in m.params! ? String(m.params![name]) : whole,
  );
}

/** 表示言語の取得・切り替えと、翻訳関数 t を返すフック */
export function useI18n() {
  // サーバーでの描画とハイドレーションは日本語で行い、その後に選択中の言語へ切り替わる
  const locale = useSyncExternalStore(subscribe, readLocale, () => DEFAULT_LOCALE);

  // <html lang> とタブのタイトルを表示言語に合わせる
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = translate(locale, "app.documentTitle");
  }, [locale]);

  const t = useCallback(
    (key: MessageKey | Msg, params?: Params) => translate(locale, key, params),
    [locale],
  );

  const setLocale = useCallback((next: Locale) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 保存できない環境では、この画面の表示だけ切り替える
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return { locale, setLocale, t, languageTag: LANGUAGE_TAG[locale] };
}
