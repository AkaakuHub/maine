# Maine Backend

## 開発

`pnpm db:setup`で開発用DBを初期化し、`pnpm start:dev`で起動する。

## Windowsサービス

FFmpegとFFprobeをPATHに追加し、バックエンドの`.env`を設定する。リポジトリのルートで`proto install`と`pnpm install`を実行する。

管理者権限のPowerShellで`pnpm service:install`を実行する。初回はWinSWで`MaineBackend`を登録し、更新時は同じコマンドでビルドと再起動を行う。Windowsの起動時に自動で開始し、異常終了時はWindowsが再起動する。

依存関係を更新する場合は、`pnpm service:stop`で停止してから`pnpm install`を実行する。

サービスは`LocalService`で動作する。動画が別のディスクにある場合は`NT SERVICE\MaineBackend`に対象フォルダーの読み取りと実行を許可する。SQLiteの保存先を`prisma`以外に設定する場合は、そのフォルダーに同サービスの変更権限を付与する。

- 状態の確認は`pnpm service:status`
- `.env`の変更を反映するには`pnpm service:restart`
- ログレベルの変更は`pnpm service:configure -- -LogLevel info`
- ログは`packages/apps/backend/service-runtime/logs`
- 停止は`pnpm service:stop`、登録の解除は`pnpm service:uninstall`
