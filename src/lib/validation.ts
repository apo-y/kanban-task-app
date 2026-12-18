// 入力チェック（要件定義書 4.7）。DB の CHECK 制約と同じ条件で判定する。
// 戻り値はエラーメッセージ（表示言語に合わせて訳すため、辞書のキーで返す）。問題がなければ null。
import { msg, type Msg } from "./i18n";
import type { MessageKey } from "./messages/ja";

function checkText(value: string, max: number, emptyKey: MessageKey): Msg | null {
  const v = value.trim();
  if (!v) return msg(emptyKey);
  if (v.length > max) return msg("validation.tooLong", { max });
  return null;
}

export function validateTaskTitle(value: string): Msg | null {
  return checkText(value, 200, "validation.titleRequired");
}

export function validateComment(value: string): Msg | null {
  return checkText(value, 500, "validation.commentRequired");
}

export function validateDisplayName(value: string): Msg | null {
  return checkText(value, 50, "validation.nameRequired");
}

export function validateEmail(value: string): Msg | null {
  const v = value.trim();
  if (!v || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
    return msg("validation.emailInvalid");
  }
  return null;
}

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_RULE_MESSAGE: Msg = msg("validation.passwordRule", {
  min: PASSWORD_MIN_LENGTH,
});

// パスワードの入力条件。画面のチェック表示と登録時の判定の両方で使う
export const PASSWORD_RULES: { label: Msg; test: (value: string) => boolean }[] = [
  {
    label: msg("password.ruleLength", { min: PASSWORD_MIN_LENGTH }),
    test: (v) => v.length >= PASSWORD_MIN_LENGTH,
  },
  { label: msg("password.ruleCase"), test: (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) },
  { label: msg("password.ruleDigit"), test: (v) => /[0-9]/.test(v) },
  // 半角記号は、空白を除く ASCII の記号すべて
  { label: msg("password.ruleSymbol"), test: (v) => /[!-/:-@[-`{-~]/.test(v) },
];

export function validatePassword(value: string): Msg | null {
  return PASSWORD_RULES.every((rule) => rule.test(value)) ? null : PASSWORD_RULE_MESSAGE;
}
