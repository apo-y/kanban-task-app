import { PASSWORD_RULES } from "@/lib/validation";

type Props = {
  id: string;
  password: string;
};

// パスワードの入力条件を一覧表示し、満たした項目にチェックを付ける
export default function PasswordChecklist({ id, password }: Props) {
  return (
    <ul id={id} className="mt-2 space-y-1 text-sm">
      {PASSWORD_RULES.map((rule) => {
        const isMet = rule.test(password);
        return (
          <li
            key={rule.label}
            className={`flex items-center gap-2 ${isMet ? "text-emerald-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}`}
          >
            <span
              aria-hidden="true"
              className={`flex h-4 w-4 items-center justify-center rounded-full border text-xs ${
                isMet ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 dark:border-slate-600"
              }`}
            >
              {isMet && "✓"}
            </span>
            {rule.label}
            {/* 読み上げソフト向けに状態を文字でも伝える */}
            <span className="sr-only">{isMet ? "（満たしています）" : "（未達成）"}</span>
          </li>
        );
      })}
    </ul>
  );
}
