# 看板ボード風タスク管理アプリ

要件定義書 v1.2（`../看板ボード風タスク管理アプリ　要件定義書_v1.2.docx`）に基づいて実装した、Next.js + Supabase 製のカンバンボード風タスク管理アプリです。

## 技術スタック

- Next.js（App Router）/ TypeScript（strict）
- Tailwind CSS
- dnd-kit（ドラッグ&ドロップ。マウス・タッチ・キーボード対応）
- Supabase（PostgreSQL・Auth・Realtime）、`@supabase/ssr`（セッションを Cookie で管理）

## 機能

- タスクの追加・完了切り替え・削除（削除後 5 秒間は「元に戻す」で取り消し可能）
- 「未完了」「完了済み」の 2 カラムのカンバンボード
  - ドラッグ&ドロップでカラム間の移動・カラム内の並び替え（並び順は DB に保存）
  - スマートフォンでは長押しでドラッグ開始、キーボードではスペースキーと矢印キーで操作
- Supabase Auth によるメールアドレス＋パスワードの新規登録・ログイン・ログアウト
- 「Googleでサインイン」（初回は自動でアカウント作成。表示名には Google アカウントの名前を使用）
- 「パスワードを忘れた方へ」からのパスワード再登録（メールで届くリンクから新しいパスワードを登録）
- アカウント情報画面（/account）で表示名・メールアドレス・パスワードを変更、退会（タスク・コメントも削除）
- RLS によるユーザーごとのデータ分離（他のユーザーのデータは API からも取得できない）
- タスクカードごとのコメント表示・追加・削除（最新 3 件表示、「すべて表示」で展開）
- 入力チェック（タスク名 200 文字、コメント 500 文字、表示名 50 文字、パスワードは 8 文字以上で半角の大文字・小文字・数字・記号を各 1 つ以上）
- 複数タブ・複数デバイス間のリアルタイム反映、保存失敗時は画面を元に戻してエラー表示
- タスクの優先度（高・中・低）と期限（日付）の設定
  - タスク追加時に指定できるほか、カード上の「優先度」「期限」から変更できる（期限は × で削除）
  - 期限切れは赤、今日・明日までは黄色で表示し、未完了タスクの「期限切れ」「今日が期限」の件数をボード上部に表示
  - 並び順を「手動（ドラッグ）」「優先度が高い順」「期限が近い順」から選べる（選択は端末ごとに保存。ドラッグでの並び替えは「手動」のときのみ）
- 多言語対応（日本語・英語・中国語（簡体字）・韓国語）
  - ヘッダー・ログイン画面の言語選択で切り替え（選択はブラウザに保存。未選択時はブラウザの言語設定に合わせる）
  - エラーメッセージ・日付の表示形式・`<html lang>`・タブのタイトルも切り替わる

## セットアップ手順

### 1. パッケージのインストール

```bash
npm install
```

### 2. Supabase プロジェクトを準備する

1. [Supabase](https://supabase.com/) でプロジェクトを作成します。
2. `SQL Editor` を開き、[`supabase/schema.sql`](supabase/schema.sql) の内容を貼り付けて実行します。
   - `profiles` / `tasks` / `comments` テーブル、トリガー、RLS ポリシー、Realtime 設定が作成されます。
   - **旧バージョン（v1.0）の `users` / `tasks` / `comments` テーブルは削除されます。**
3. `Authentication > Sign In / Providers > Email` で次のように設定します。
   - **Confirm email をオフ**（登録後すぐにログインできるようにするため）
   - **Minimum password length を 8**
   - **Password requirements を「大文字・小文字・数字・記号をすべて必須」**（Lowercase, uppercase letters, digits and symbols）
   - **パスワード変更時に現在のパスワードを必須にする設定をオン**（アカウント情報画面でのパスワード変更時に、現在のパスワードを Supabase 側で検証するため）
4. `Authentication > URL Configuration` で、パスワード再登録メールのリンクの戻り先を許可します。
   - **Site URL** を `http://localhost:3001` にするか、**Redirect URLs** に `http://localhost:3001` を追加します。
   - 許可されていない場合、メールのリンクは Site URL（初期値 `http://localhost:3000`）に戻ってしまいます。
5. 「Googleでサインイン」を使うには、Google 側と Supabase 側の両方で設定します。
   1. [Google Cloud Console](https://console.cloud.google.com/) の `APIs & Services` で、OAuth 同意画面を作成し、`Credentials > Create credentials > OAuth client ID` から **ウェブアプリケーション** の OAuth クライアントを作成します。
      - **承認済みの JavaScript 生成元** に `http://localhost:3001` を追加します。
      - **承認済みのリダイレクト URI** に Supabase の `Authentication > Sign In / Providers > Google` に表示される **Callback URL**（`https://<プロジェクトID>.supabase.co/auth/v1/callback`）を追加します。
   2. Supabase の `Authentication > Sign In / Providers > Google` を有効にし、作成したクライアント ID とクライアントシークレットを入力して保存します。
   3. 手順 4 の Redirect URLs（`http://localhost:3001`）は Google サインインの戻り先としても使われます。
   4. 既に `schema.sql` を実行済みの場合は、データを消さないよう `schema.sql` は再実行せず、[`supabase/google-signin.sql`](supabase/google-signin.sql) だけを SQL Editor で実行します（Google アカウントの名前を表示名に使うための変更です）。
   - 同じメールアドレスでメール＋パスワードの登録済みアカウントがある場合、Supabase がそのアカウントに Google を紐付けるため、どちらの方法でも同じボードにログインできます。
   - Google だけで登録したアカウントにはパスワードがないため、アカウント情報画面ではパスワード変更欄の代わりに案内を表示します。
6. **既に `schema.sql` を実行済みの場合**は、優先度・期限の列を追加するため、[`supabase/priority-due-date.sql`](supabase/priority-due-date.sql) を SQL Editor で実行します（`schema.sql` は再実行しないでください。既存のタスクは優先度「中」・期限なしになります）。
7. パスワード再登録メールは Supabase 標準のメール送信機能で送られます。標準機能は **1時間あたりの送信数が少なく、Supabase の組織メンバーのメールアドレスにしか届きません**。それ以外のアドレスで試す場合は `Authentication > Emails > SMTP Settings` で独自の SMTP サーバーを設定してください。

### 3. 環境変数を設定する

`.env.local.example` を `.env.local` としてコピーし、Supabase プロジェクトの `Settings > API` にある値を設定します。

```bash
cp .env.local.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

- `.env.local` は Git にコミットしないでください（`.gitignore` で除外済みです）。
- **service_role キーは設定しないでください。** anon キーはブラウザに公開される前提のキーで、データの保護は RLS で行います。

### 4. テスト用アカウントを作成する

アプリの「新規登録」から、動作確認用のアカウント（例: 田中太郎・佐藤花子・山田次郎）を作成します。パスワードはリポジトリにコミットせず、各自で管理してください。

### 5. 開発サーバーを起動する

```bash
npm run dev
```

[http://localhost:3001](http://localhost:3001) を開いて動作を確認します。

## DB の型定義について

`src/lib/database.types.ts` は Supabase の型生成で作成したファイルです。`supabase/schema.sql` を変更したら、次のコマンドで作り直してください。

```bash
npx supabase gen types typescript --project-id <プロジェクトID> > src/lib/database.types.ts
```

## 注意事項（要件定義書の除外範囲）

- メール確認（Confirm email）は無効化して使う前提です。本番では有効化が必要です。
- ソーシャルログインは Google のみ対応しています。タスクの共有は対象外です（パスワードは、アカウント情報画面での変更と「パスワードを忘れた方へ」からの再登録に対応しています）。
- パスワード再登録のリンクは、送信を依頼したのと同じブラウザで開く必要があります（PKCE 方式のため）。
- 本番環境へのデプロイ、CI/CD、自動テスト、ファイル添付は対象外です。
- 多言語対応は画面の文言が対象です。Supabase から送られるメール（パスワード再登録など）の文面と、Supabase の設定不足を知らせる開発者向けの画面は日本語のままです。

## ディレクトリ構成

```
src/
  app/
    layout.tsx             # ルートレイアウト（フォント・メタデータ）
    page.tsx               # ログイン状態に応じて画面を切り替えるエントリーポイント
    globals.css            # Tailwind CSS の読み込みとベーススタイル
  components/
    LoginScreen.tsx        # ログイン／新規登録／パスワードを忘れた方へ（Supabase Auth）
    ResetPasswordScreen.tsx # メールのリンクから戻ったときの新しいパスワード登録
    Header.tsx             # ヘッダー（ようこそ表示・言語・アカウント情報リンク・ログアウト・退会）
    LanguageSelect.tsx     # 表示言語の切り替え
    AccountSettings.tsx    # アカウント情報（表示名・メール・パスワード）編集
    DeleteAccountModal.tsx # 退会の確認
    Modal.tsx              # モーダルの共通部品
    FieldError.tsx         # 入力欄の下に出すエラーメッセージ
    KanbanBoard.tsx        # タスクの追加・更新・削除・D&D・リアルタイム購読
    TaskColumn.tsx         # カラム（未完了／完了済み）
    TaskCard.tsx           # タスクカード（完了切り替え・削除・優先度・期限・コメント）
  lib/
    supabase.ts            # Supabase クライアント（@supabase/ssr）
    database.types.ts      # Supabase の型生成で作成した DB の型
    types.ts               # Profile / Task / Comment 型
    board.ts               # データ取得（タスク・コメント・プロフィール）
    useAuth.ts             # ログイン状態を購読するフック
    validation.ts          # 入力チェック
    position.ts            # 並び順（position）の計算
    due.ts                 # 期限の計算（期限切れ・今日まで・あと何日）と表示形式
    taskSort.ts            # 優先度順・期限順の並び替え
    i18n.ts                # 表示言語の切り替え・翻訳（useI18n）
    messages/              # 言語ごとの辞書（ja.ts が基準。en / zh / ko）
supabase/
  schema.sql               # テーブル・トリガー・RLS・Realtime 設定
  priority-due-date.sql    # 既存の DB に優先度・期限の列を追加する
```
