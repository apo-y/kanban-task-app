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

export function validatePassword(value: string): string {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `パスワードは${PASSWORD_MIN_LENGTH}文字以上で入力してください`;
  }
  return "";
}
