// 入力チェック（要件定義書 4.7）。DB の CHECK 制約と同じ条件で判定する。
// 戻り値はエラーメッセージ。問題がなければ空文字。

function checkText(value: string, max: number, emptyMessage: string): string {
  const v = value.trim();
  if (!v) return emptyMessage;
  if (v.length > max) return `${max}文字以内で入力してください`;
  return "";
}

export function validateTaskTitle(value: string): string {
  return checkText(value, 200, "タスク名を入力してください");
}

export function validateComment(value: string): string {
  return checkText(value, 500, "コメントを入力してください");
}

export function validateDisplayName(value: string): string {
  return checkText(value, 50, "表示名を入力してください");
}

export function validateEmail(value: string): string {
  const v = value.trim();
  if (!v || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
    return "正しいメールアドレスを入力してください";
  }
  return "";
}

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_RULE_MESSAGE = `パスワードは${PASSWORD_MIN_LENGTH}文字以上で、半角の大文字・小文字・数字・記号をそれぞれ1つ以上含めてください`;

// パスワードの入力条件。画面のチェック表示と登録時の判定の両方で使う
export const PASSWORD_RULES: { label: string; test: (value: string) => boolean }[] = [
  {
    label: `${PASSWORD_MIN_LENGTH}文字以上`,
    test: (v) => v.length >= PASSWORD_MIN_LENGTH,
  },
  { label: "半角の大文字・小文字", test: (v) => /[A-Z]/.test(v) && /[a-z]/.test(v) },
  { label: "半角の数字", test: (v) => /[0-9]/.test(v) },
  // 半角記号は、空白を除く ASCII の記号すべて
  { label: "半角の記号", test: (v) => /[!-/:-@[-`{-~]/.test(v) },
];

export function validatePassword(value: string): string {
  return PASSWORD_RULES.every((rule) => rule.test(value)) ? "" : PASSWORD_RULE_MESSAGE;
}
