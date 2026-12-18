// 期限（"YYYY-MM-DD" の日付文字列）の計算。日付はすべて利用者の端末のタイムゾーンで扱う

export type DueState = "overdue" | "today" | "tomorrow" | "soon" | "later";

// 「期限が近い」とみなす日数（今日・明日を除く）
const SOON_DAYS = 3;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** 今日の日付（"YYYY-MM-DD"） */
export function todayISO(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function toUTC(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** 期限までの日数（今日が期限なら 0、過ぎていれば負の数） */
export function daysUntil(due: string, today = todayISO()): number {
  return Math.round((toUTC(due) - toUTC(today)) / 86_400_000);
}

export function dueState(due: string, today = todayISO()): DueState {
  const days = daysUntil(due, today);
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days <= SOON_DAYS) return "soon";
  return "later";
}

/** 期限を画面表示用に整形する（今年なら年を省略） */
export function formatDue(due: string, intlLocale: string, today = todayISO()): string {
  const [y, m, d] = due.split("-").map(Number);
  const sameYear = String(y) === today.slice(0, 4);
  return new Intl.DateTimeFormat(intlLocale, {
    year: sameYear ? undefined : "numeric",
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(new Date(y, m - 1, d));
}
