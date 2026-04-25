# Changelog

All notable changes to this project will be documented in this file.
このファイルにはプロジェクトの主要な変更履歴を記録します。

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
フォーマットは [Keep a Changelog](https://keepachangelog.com/ja/1.1.0/) に準拠し、バージョニングは [Semantic Versioning](https://semver.org/lang/ja/) に従います。

## [0.1.0] - 2026-04-25

Initial public release. / 初の公開リリース。

### Added / 追加

- Read-only viewing of Microsoft Access `.mdb` / `.accdb` files (no write path exists). / Microsoft Access の `.mdb` / `.accdb` ファイルの読み取り専用閲覧（書き込み経路は存在しません）。
- Sidebar table picker showing all user tables. / ユーザーテーブル一覧を表示するサイドバー。
- Virtualized table view powered by `react-virtualized` for large row counts. / `react-virtualized` による仮想スクロールで大量行に対応したテーブル表示。
- Type-aware filtering with operators per column type (string / number / date / boolean). / カラム型ごと（文字列・数値・日付・真偽値）に演算子を切り替える型対応フィルタ。
- Click-to-sort table headers (asc ⇄ desc toggle, type-aware comparison). / カラムヘッダクリックによる昇順／降順ソート（型に応じた比較）。
- Per-column visibility toggle, plus show-all / hide-all shortcuts. / カラムごとの表示トグルと、一括表示／一括非表示。
- CSV export of the filtered + sorted result as UTF-8 with BOM. / フィルタ・ソート適用後のデータを BOM 付き UTF-8 CSV で出力。
- Status bar showing file path, row count, filtered count, and visible column count. / ファイルパス、行数、フィルタ後の件数、表示中カラム数を表示するステータスバー。
- Native menu with `Open…` (Cmd/Ctrl+O). / `Open…`（Cmd/Ctrl+O）を含むネイティブメニュー。
- File association for `.mdb` / `.accdb` (registered as Viewer at packaging time). / パッケージビルド時に `.mdb` / `.accdb` を Viewer として関連付け。
- Cross-platform packaging via `electron-builder` for macOS / Windows / Linux. / `electron-builder` による macOS / Windows / Linux 向けパッケージング。

### Security / セキュリティ

- `contextIsolation: true` and `nodeIntegration: false`. The renderer can only reach the main process through the `electronAPI` exposed in `public/preload.js`. / `contextIsolation: true` および `nodeIntegration: false`。Renderer は `public/preload.js` で公開された `electronAPI` 経由でのみ Main にアクセス可能。

[0.1.0]: https://github.com/takaaki-mizuno/mdb-viewer/releases/tag/v0.1.0
