# バカブラックジャック

21を超えても負けにならない、CPU対戦トランプゲーム。Vite + React + TypeScript の静的 SPA。

## 開発

- 必要条件: Node.js 22（`.node-version`）
- 依存関係の導入: `npm ci`
- 開発サーバー: `npm run dev`（http://localhost:3000）
- 型チェック: `npm run lint`
- 本番ビルド: `npm run build`
- 本番依存の脆弱性監査: `npm run audit:prod`

## デプロイ（Cloudflare）

Cloudflare の Git 連携で `main` への push 時にビルド・配信する。初回のみ以下を設定する。

- Build command: `npm ci && npm run build`
- Build output directory: `dist`
- Environment variable: `NODE_VERSION=22.23.5`

`public/_headers` により、セキュリティヘッダと `index.html` の再検証設定を付与する。

## 依存更新

- Renovate の Dependency Dashboard Issue を確認する
- CI（`.github/workflows/ci.yml`）が green の devDependencies の patch / minor と dependencies の patch は自動マージ対象
- dependencies の minor と major、および devDependencies の major は内容を確認してからマージする
- major は Dashboard で承認してからマージする
- 月次の確認項目は `docs/maintenance.md`

## GitHub の初回設定（手動）

- Actions を有効化する
- CodeQL の default setup を有効化する
- Dependabot alerts を有効化する（Renovate と重複するため Security updates は無効のままでよい）
- Secret scanning と Push protection を有効化する
- Private vulnerability reporting を有効化する
- `main` の branch protection / ruleset で `ci / check` を必須にする
- Auto-merge を有効化する
- Renovate アプリをリポジトリに導入する

## セキュリティ

脆弱性は `SECURITY.md` の手順で非公開報告する。
