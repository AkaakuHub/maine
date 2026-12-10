# Maine Frontend

リポジトリのルートで`pnpm install`を実行した後、フロントエンドのディレクトリで`pnpm exec vp dev`を実行する。開発URLは`https://localhost:3000`。APIの接続先は`.env.development`の`NEXT_PUBLIC_API_URL`で指定する。

Cloudflare Workers Buildsで`NEXT_PUBLIC_API_URL`に本番APIのHTTPS URLを設定する。`pnpm build`が生成する`dist`を`wrangler.jsonc`で配信する。再生画面などのURLへの直接アクセスもReact Routerが処理する。

ローカルで本番ビルドを確認する場合は、`.env.production`にAPIのURLを設定して`pnpm build`を実行する。
