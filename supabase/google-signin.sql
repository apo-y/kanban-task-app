-- 「Googleでサインイン」対応のための差分 SQL
-- 既に schema.sql を実行済みの Supabase プロジェクトでは、schema.sql を再実行せず
-- （テーブルが削除されデータが消えるため）、このファイルだけを SQL Editor で実行してください。
--
-- 変更点: 新規登録時に作る profiles の表示名に、Google アカウントの名前（full_name / name）を使う。
--         表示名の上限 50 文字に収まるよう切り詰める。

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

revoke execute on function public.handle_new_user() from public, anon, authenticated;
