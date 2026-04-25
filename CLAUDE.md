# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
つねに plan モードを使うこと

## プロジェクト概要

Microsoft Access の `.mdb` / `.accdb` ファイルを**読み取り専用**で閲覧する Electron + React デスクトップアプリ。UI 文言・設計ドキュメントは日本語。

## 開発コマンド

| 用途 | コマンド |
|------|---------|
| 開発（Electron + React dev server） | `npm run electron-dev` |
| ブラウザのみで React 単体確認 | `npm start`（port 3000） |
| 単一テスト実行 | `npm test -- --testPathPattern=App.test.js` |
| プロダクションビルド（macOS） | `npm run electron-build` |
| Windows / Linux ビルド | `npm run electron-build:win` / `:linux` |

- `electron-dev` は **port 13000** で CRA を起動し、`wait-on` で待機してから Electron を開く（CRA デフォルトの 3000 ではない）。
- Electron のメインエントリは `public/electron.js`（`package.json` の `main` を参照）。
- Lint は CRA 同梱の `eslintConfig` のみ。スタンドアロン lint スクリプトは無い。
- テストは現状 CRA ボイラープレートの `src/App.test.js` しか存在せず、アプリ固有のテストは未整備。

## アーキテクチャ

Electron 標準の 3 プロセス構成。Renderer 側では **すべてのデータ操作はインメモリ**（開いた MDB を Main に保持したまま、選択テーブル全行を一度に Renderer に転送してフィルタ・CSV 出力を行う）。

```
Main (public/electron.js)   ── mdb-reader でパース、Buffer を保持
      ↑ ipcMain.handle
Preload (public/preload.js) ── contextBridge で window.electronAPI を公開
      ↑ invoke
Renderer (src/)             ── React + useMdb フックでステート一元管理
```

### Main プロセスの状態

`currentMdb` と `currentFilePath` をモジュールスコープで保持。**シングルウィンドウ前提**で設計されており、複数ファイルを同時に開くことは想定されていない。

### IPC チャンネル（`public/electron.js` ⇄ `public/preload.js`）

| チャンネル | 役割 |
|-----------|------|
| `open-file-dialog` | ダイアログ → ファイル読み込み → テーブル名配列を返す |
| `get-table-names` | 開いている MDB のテーブル名一覧 |
| `get-table-columns` | 指定テーブルの `{name, type, size}` 配列 |
| `get-table-data` | 指定テーブルの全行を一括返却 |
| `save-csv-file` | Renderer で生成した CSV 文字列を保存（BOM 付き UTF-8） |
| `menu-open-file`（Main→Renderer） | ネイティブメニューの Open から Renderer にトリガー |

`get-table-data` のレスポンス生成時に **値を正規化**している（`public/electron.js`）:
- `Buffer` / `Uint8Array` → `"[Binary: N bytes]"` 文字列
- `Date` → ISO 文字列
- `null` / `undefined` → 空文字

この変換は Renderer が型を意識せずに表示・CSV 化できるようにするためのもので、**フィルタ判定のロジック（`useMdb.js`）はこの変換後の値を前提にしている**。Main 側の変換を変える場合は Renderer 側も合わせて見直すこと。

### Renderer プロセス

- `src/App.js` はレイアウトと分岐のみ。状態は `src/hooks/useMdb.js` に集約。
- `useMdb` が **テーブルの生データ（`data`）とフィルタ適用後（`filteredData`）の両方** を返す。CSV 出力・行数表示はフィルタ適用後を使う。
- フィルタは `getColumnCategory(type)` でカラムを `number` / `date` / `boolean` / `string` に分類し、カテゴリごとに使える演算子セットを切り替える（`src/components/FilterBar.js` の `OPERATORS` マップ）。`getColumnCategory` は `useMdb.js` から named export されており、FilterBar から import されている点に注意（フック ↔ コンポーネントの片方向依存）。
- `src/components/TableView.js` は `react-virtualized` の `Grid` を **ヘッダ用・ボディ用の 2 つ**使い、`ScrollSync` で水平スクロールを同期させるパターン。ヘッダ上での wheel イベントを手動でボディにフォワードしている（`handleHeaderWheel`）ので、ヘッダの DOM 構造を変える場合は破損しやすい。
- カラム幅は先頭 `SAMPLE_ROWS = 100` 行のみを見てヒューリスティックに決定し、ドラッグで手動リサイズ可能（`computeAutoWidths` と `handleResizeStart`）。

### セキュリティ設定

`contextIsolation: true` / `nodeIntegration: false`。Renderer から Node API には触れず、`window.electronAPI`（preload で公開）のみが窓口。新しい IPC を足すときは必ず `preload.js` に露出させる。

## ファイル関連付け

`package.json` の `build.fileAssociations` で `.mdb` / `.accdb` を Viewer ロールとして登録済み。パッケージビルド時のみ有効（開発中の OS の関連付けには影響しない）。

## 設計ドキュメント

`documents/architecture.md`, `documents/component-design.md`, `documents/ipc-protocol.md` に日本語の設計書がある。**ただしコードより古い**:
- `component-design.md` に `FilterBar` / `StatusBar`（現行版）の記述が無い。
- `ipc-protocol.md` の `get-table-data` は `rowOffset` / `rowLimit` を記載しているが、現コードは未対応（全件返す）。`save-csv-file` も未記載。

参考にするのは問題ないが、食い違いが出たらコードを正とすること。修正した際はドキュメントも合わせて更新するのが望ましい。
