-- 看板ボード風タスク管理アプリ - データベーススキーマ（要件定義書 v1.1 第8章）
-- Supabase の SQL Editor でこのファイルの内容を実行してください。
--
-- 注意: 旧バージョン（v1.0）の users / tasks / comments テーブルを削除してから作り直します。
--       既存のデータはすべて消えます。

-- =========================================
-- 旧テーブルの削除（v1.0 からの移行）
-- =========================================
drop table if exists public.comments cascade;
drop table if exists public.tasks cascade;
drop table if exists public.users cascade;
drop table if exists public.profiles cascade;

-- =========================================
-- profiles テーブル（auth.users と 1 対 1。表示名を持つ）
-- メールアドレスとパスワードは Supabase Auth（auth.users）が管理する
-- =========================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 50),
  created_at timestamp with time zone not null default now()
);

-- =========================================
-- tasks テーブル
-- =========================================
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles(id) on delete cascade,
  title text not null
    check (char_length(btrim(title)) between 1 and 200),
  status text not null default 'todo'
    check (status in ('todo', 'done')),
  -- 優先度（high: 高 / medium: 中 / low: 低）
  priority text not null default 'medium'
    constraint tasks_priority_check check (priority in ('high', 'medium', 'low')),
  -- 期限（日付のみ。未設定は null）
  due_date date,
  position double precision not null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

-- =========================================
-- comments テーブル
-- =========================================
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null default auth.uid()
    references public.profiles(id) on delete cascade,
  body text not null
    check (char_length(btrim(body)) between 1 and 500),
  created_at timestamp with time zone not null default now()
);

-- =========================================
-- インデックス（8.5）
-- =========================================
create index tasks_user_status_position_idx
  on public.tasks (user_id, status, position);
create index comments_task_created_idx
  on public.comments (task_id, created_at);
create index comments_user_id_idx
  on public.comments (user_id);

-- =========================================
-- トリガー
-- =========================================

-- tasks.updated_at を更新時に自動で NOW() にする
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 新規登録時に profiles を自動作成する
-- （signUp の options.data.display_name を表示名として使う。
--   Google でサインインした場合は Google アカウントの名前（full_name / name）を使う。
--   表示名の上限 50 文字に収まるよう切り詰める）
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
        nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
        split_part(new.email, '@', 1)
      ),
      50
    )
  );
  return new;
end;
$$;

-- トリガー専用の関数なので、API（/rest/v1/rpc）から直接呼べないようにする
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================
-- 退会（自分のアカウントを削除する）
-- auth.users を消すと profiles → tasks → comments が連鎖削除される
-- =========================================
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- =========================================
-- 死活確認用（GitHub Actions の keep-alive から呼ぶ）
-- データを一切返さないため、未ログイン（anon）でも実行できるようにする
-- =========================================
create or replace function public.ping()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$ select 1 $$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;

-- =========================================
-- テーブルアクセス権限
-- 未ログイン（anon）には一切の権限を与えない。RLS はこの上に重ねて適用される
-- =========================================
revoke all on public.profiles, public.tasks, public.comments from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, delete on public.comments to authenticated;

-- =========================================
-- Row Level Security（8.6）
-- ログイン中のユーザー（auth.uid()）が自分のデータだけを操作できる
-- =========================================
alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.comments enable row level security;

-- profiles: 自分の行のみ参照・更新
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- tasks: 自分のタスクのみ全操作
create policy "tasks_select_own" on public.tasks
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "tasks_insert_own" on public.tasks
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "tasks_delete_own" on public.tasks
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- comments: 自分のタスクに付いたコメントのみ参照
create policy "comments_select_own_task" on public.comments
  for select to authenticated
  using (
    exists (
      select 1 from public.tasks t
      where t.id = task_id and t.user_id = (select auth.uid())
    )
  );

-- comments: 自分のタスクに、自分を投稿者としてのみ追加
create policy "comments_insert_own_task" on public.comments
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and t.user_id = (select auth.uid())
    )
  );

-- comments: 自分が投稿したコメントのみ削除
create policy "comments_delete_own" on public.comments
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- =========================================
-- Realtime 設定（8.7）
-- =========================================
alter table public.tasks replica identity full;
alter table public.comments replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'comments'
  ) then
    alter publication supabase_realtime add table public.comments;
  end if;
end $$;
