# 定期メンテナンス

- 最終確認: 未実施
- 次回予定: 月1回

## 月次チェック（30分）

- [ ] Renovate の Dependency Dashboard を確認し、承認待ちの major 更新を判断する
- [ ] `main` の CI が green であることを確認する
- [ ] `npm run audit:prod` を実行し、High 以上の脆弱性がないか確認する
- [ ] Cloudflare の直近ビルドログとデプロイ結果を確認する
- [ ] Cloudflare の WAF / レート制限イベントを確認する
- [ ] Node.js 22 のサポート状況と Cloudflare ビルドイメージの対応を確認する（`NODE_VERSION=22.23.5` が使えない場合は `22` に落とす）
- [ ] GitHub の Private vulnerability reporting が有効であることを確認する
- [ ] 最終確認日を更新する

## 既知の警告

- `vite build` が `vite.config.ts` の `__dirname` について将来非対応の警告を出す。`import.meta.dirname` への置換を検討する。

## 更新の原則

- devDependencies の patch / minor と dependencies の patch は、CI が green なら自動マージ対象とする
- dependencies の minor と major、および devDependencies の major は内容を確認してからマージする
- major は手元で `npm ci && npm run lint && npm run build` と動作確認を行う
- lockfile は必ずコミットし、ビルドは `npm ci` で再現する
