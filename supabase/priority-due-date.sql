-- 看板ボード風タスク管理アプリ - 優先度・期限の追加
-- 既に schema.sql を実行済みのプロジェクトでは、データを消さないよう schema.sql は再実行せず、
-- このファイルだけを Supabase の SQL Editor で実行してください。
-- （何度実行しても同じ結果になります）

-- 優先度（high: 高 / medium: 中 / low: 低）。既存のタスクは「中」になる
alter table public.tasks
  add column if not exists priority text not null default 'medium';

alter table public.tasks
  drop constraint if exists tasks_priority_check;
alter table public.tasks
  add constraint tasks_priority_check check (priority in ('high', 'medium', 'low'));

-- 期限（日付のみ。未設定は null）
alter table public.tasks
  add column if not exists due_date date;
