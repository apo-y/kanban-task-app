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

// 画面のラベルに表示する入力条件
export const PASSWORD_RULE_LABEL = `${PASSWORD_MIN_LENGTH}文字以上、半角の大文字・小文字・数字・記号を各1つ以上`;

export const PASSWORD_RULE_MESSAGE = `パスワードは${PASSWORD_MIN_LENGTH}文字以上で、半角の大文字・小文字・数字・記号をそれぞれ1つ以上含めてください`;

// それぞれ1つ以上必要な文字の種類
const PASSWORD_REQUIRED_PATTERNS = [
  /[A-Z]/,
  /[a-z]/,
  /[0-9]/,
  // 半角記号（空白を除く ASCII の記号すべて）
  /[!-/:-@[-`{-~]/,
];

export function validatePassword(value: string): string {
  const isValid =
    value.length >= PASSWORD_MIN_LENGTH &&
    PASSWORD_REQUIRED_PATTERNS.every((pattern) => pattern.test(value));
  return isValid ? "" : PASSWORD_RULE_MESSAGE;
}
