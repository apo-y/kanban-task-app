// 日本語（基準の辞書）。ここにあるキーを、ほかの言語の辞書もすべて持つ必要がある。
// {name} のような部分は、表示時に値が差し込まれる。
export const ja = {
  // ---- 共通 ----
  "app.title": "看板ボード風タスク管理",
  "app.documentTitle": "看板ボード風タスク管理アプリ",
  "common.loading": "読み込み中...",
  "common.add": "追加",
  "common.cancel": "キャンセル",
  "common.saving": "保存中...",
  "common.saveError": "保存に失敗しました。もう一度お試しください",
  "language.label": "表示言語",
  "theme.label": "表示テーマ",
  "theme.light": "ライト",
  "theme.dark": "ダーク",
  "theme.system": "システム設定に合わせる",

  // ---- ログイン状態の案内 ----
  "notice.oauthFailed": "Googleでサインインできませんでした。もう一度お試しください",
  "notice.linkInvalid":
    "メールのリンクが無効か、有効期限が切れています。「パスワードを忘れた方へ」からもう一度お試しください",
  "notice.sessionExpired": "再度ログインしてください",

  // ---- ヘッダー ----
  "header.welcome": "ようこそ、{name}さん",
  "header.account": "アカウント情報",
  "header.logout": "ログアウト",
  "header.deleteAccount": "退会",
  "account.backToBoard": "ボードに戻る",

  // ---- ボード ----
  "board.newTaskPlaceholder": "新しいタスクを入力...",
  "board.newTaskLabel": "新しいタスク名",
  "board.priority": "優先度",
  "board.dueDate": "期限",
  "board.deletedError": "このタスクは削除されています",
  "board.deleteError": "タスクの削除に失敗しました。もう一度お試しください",
  "board.fetchError": "タスクの取得に失敗しました。",
  "board.reload": "再読み込み",
  "board.dndInstructions":
    "スペースキーでカードを持ち上げ、矢印キーで移動し、もう一度スペースキーで置きます。Esc キーで取り消します。",
  "board.deletedToast": "「{title}」を削除しました",
  "board.deletedToastComments": "（コメント{count}件も削除）",
  "board.undo": "元に戻す",
  "board.sortLabel": "並び順",
  "board.sortManual": "手動（ドラッグ）",
  "board.sortPriority": "優先度が高い順",
  "board.sortDue": "期限が近い順",
  "board.sortHint": "ドラッグでの並び替えは、並び順が「手動」のときに使えます",
  "board.summaryOverdue": "期限切れ {count}件",
  "board.summaryToday": "今日が期限 {count}件",

  // ---- カラム ----
  "status.todo": "未完了",
  "status.done": "完了済み",
  "column.label": "{title}（{count}件）",
  "column.heading": "{title}（{count}）",
  "column.empty": "タスクはありません",

  // ---- 優先度・期限 ----
  "priority.high": "高",
  "priority.medium": "中",
  "priority.low": "低",
  "due.overdue": "期限切れ",
  "due.today": "今日まで",
  "due.tomorrow": "明日まで",
  "due.daysLeft": "あと{days}日",

  // ---- タスクカード ----
  "card.dragHandle": "「{title}」をドラッグして移動",
  "card.markDone": "完了にする",
  "card.markTodo": "未完了に戻す",
  "card.delete": "「{title}」を削除",
  "card.priorityLabel": "「{title}」の優先度",
  "card.setDue": "期限を設定",
  "card.dueLabel": "「{title}」の期限（{due}）を変更",
  "card.setDueLabel": "「{title}」の期限を設定",
  "card.clearDue": "「{title}」の期限を削除",
  "card.noComments": "コメントはありません",
  "card.showLatest": "最新3件のみ表示",
  "card.showAll": "すべて表示（{count}件）",
  "card.unknownAuthor": "（不明）",
  "card.deleteComment": "コメントを削除",
  "card.commentPlaceholder": "コメントを追加...",
  "card.commentLabel": "「{title}」へのコメント",

  // ---- 入力チェック ----
  "validation.titleRequired": "タスク名を入力してください",
  "validation.commentRequired": "コメントを入力してください",
  "validation.nameRequired": "表示名を入力してください",
  "validation.tooLong": "{max}文字以内で入力してください",
  "validation.emailInvalid": "正しいメールアドレスを入力してください",
  "validation.passwordRequired": "パスワードを入力してください",
  "validation.passwordRule":
    "パスワードは{min}文字以上で、半角の大文字・小文字・数字・記号をそれぞれ1つ以上含めてください",
  "validation.passwordMismatch": "確認用のパスワードが一致しません",
  "validation.samePassword": "以前と異なるパスワードを入力してください",
  "validation.emailExists": "このメールアドレスは既に登録されています",
  "validation.currentRequired": "現在のパスワードを入力してください",
  "validation.currentWrong": "現在のパスワードが正しくありません",
  "password.ruleLength": "{min}文字以上",
  "password.ruleCase": "半角の大文字・小文字",
  "password.ruleDigit": "半角の数字",
  "password.ruleSymbol": "半角の記号",
  "password.met": "（満たしています）",
  "password.unmet": "（未達成）",

  // ---- ログイン・新規登録 ----
  "login.promptLogin": "ログインしてください",
  "login.promptSignup": "新規登録してください",
  "login.forgotTitle": "パスワードを忘れた方へ",
  "login.tabLogin": "ログイン",
  "login.tabSignup": "新規登録",
  "login.forgotIntro":
    "登録したメールアドレスを入力してください。パスワードを再登録するためのリンクをお送りします。",
  "login.google": "Googleでサインイン",
  "login.or": "または",
  "login.displayName": "表示名",
  "login.displayNamePlaceholder": "山田太郎",
  "login.email": "メールアドレス",
  "login.password": "パスワード",
  "login.submitLogin": "ログイン",
  "login.loggingIn": "ログイン中...",
  "login.submitSignup": "登録してログイン",
  "login.signingUp": "登録中...",
  "login.sendResetMail": "再登録用のメールを送信",
  "login.resendMail": "メールを再送信",
  "login.sending": "送信中...",
  "login.backToLogin": "ログイン画面に戻る",
  "login.googleError": "Googleでサインインできませんでした。時間をおいてもう一度お試しください",
  "login.mailLimit": "メールの送信回数が上限に達しました。しばらく時間をおいてからお試しください",
  "login.mailError": "メールを送信できませんでした。時間をおいてもう一度お試しください",
  "login.mailSent":
    "入力したメールアドレスが登録されている場合、パスワード再登録用のメールを送信しました。メール内のリンクを開き、新しいパスワードを登録してください。",
  "login.invalidCredentials": "メールアドレスまたはパスワードが正しくありません",
  "login.loginError": "ログインに失敗しました。時間をおいてもう一度お試しください",
  "login.signupError": "登録に失敗しました。時間をおいてもう一度お試しください",
  "login.noSession":
    "登録しましたが自動ログインできませんでした。Supabase の「Confirm email」がオフになっているか確認してください",

  // ---- パスワードの再登録 ----
  "reset.title": "パスワードの再登録",
  "reset.done": "新しいパスワードを登録しました。次回からは新しいパスワードでログインしてください。",
  "reset.toBoard": "タスクボードへ進む",
  "reset.prompt": "新しいパスワードを入力してください",
  "reset.newPassword": "新しいパスワード",
  "reset.confirmPassword": "新しいパスワード（確認用）",
  "reset.submit": "パスワードを再登録",
  "reset.cancel": "再登録せずにログイン画面に戻る",
  "reset.error": "パスワードを再登録できませんでした。時間をおいてもう一度お試しください",

  // ---- アカウント情報 ----
  "account.googleOnly":
    "Googleでサインインしているため、パスワードは設定されていません。ログインには「Googleでサインイン」をお使いください。",
  "account.nameSaved": "表示名を変更しました",
  "account.saveName": "表示名を保存",
  "account.sameEmail": "現在と同じメールアドレスです",
  "account.emailError": "メールアドレスの変更に失敗しました。もう一度お試しください",
  "account.emailConfirmSent": "確認メールを {email} に送信しました。メール内のリンクを開くと変更が完了します",
  "account.emailChanged": "メールアドレスを変更しました",
  "account.saveEmail": "メールアドレスを保存",
  "account.currentPassword": "現在のパスワード",
  "account.passwordError": "パスワードを変更できませんでした。時間をおいてもう一度お試しください",
  "account.passwordChanged": "パスワードを変更しました。次回から新しいパスワードでログインしてください",
  "account.changing": "変更中...",
  "account.changePassword": "パスワードを変更",

  // ---- 退会 ----
  "delete.target": "アカウント「{name}（{email}）」を削除します。",
  "delete.warning": "あなたのタスクとコメントもすべて削除されます。この操作は取り消せません。",
  "delete.confirmLabel": "確認のため、表示名「{name}」を入力してください",
  "delete.error": "退会に失敗しました。もう一度お試しください",
  "delete.deleting": "削除中...",
  "delete.submit": "退会する",
};

export type MessageKey = keyof typeof ja;
export type Messages = Record<MessageKey, string>;
