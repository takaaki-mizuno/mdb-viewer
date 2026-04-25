<p align="center">
  <img src="assets/icon.png" alt="MDB Viewer" width="128">
</p>

<p align="center">
  <a href="https://github.com/takaaki-mizuno/mdb-viewer/releases/latest">
    <img src="https://img.shields.io/github/v/release/takaaki-mizuno/mdb-viewer?display_name=tag&sort=semver" alt="Latest release">
  </a>
</p>

# MDB Viewer

> 🇯🇵 [日本語の方はこちら](#mdb-viewer-日本語)

A read-only desktop viewer for Microsoft Access `.mdb` / `.accdb` files, built with Electron and React. Inspect table structures and rows safely on machines that do not have Microsoft Access installed.

## Features

- **Read-only by design** — there is no code path that writes back to the opened file.
- **Browse tables and rows** — pick a table from the list and view its contents.
- **Type-aware filtering** — filter operators are switched per column type (number / date / boolean / string).
- **CSV export** — save the filtered result as UTF-8 CSV with a BOM.
- **Smooth large-table rendering** — header and body are two [`react-virtualized`](https://github.com/bvaughn/react-virtualized) Grids kept in sync via `ScrollSync`.
- **`.mdb` / `.accdb` file association** — registered as a Viewer role at packaging time (see `build.fileAssociations` in `package.json`).
- **Cross-platform** — macOS / Windows / Linux.

## Requirements

- Node.js (a version that supports CRA 5 and Electron 40; Node.js 18+ recommended)
- npm

## Setup

```bash
npm install
```

## Development

| Purpose | Command | Notes |
|---------|---------|-------|
| Electron + React dev server | `npm run electron-dev` | Starts CRA on **port 13000**, waits with `wait-on`, then launches Electron. (Not the CRA default 3000.) |
| React-only in the browser | `npm start` | Port 3000. Electron-only features such as the file dialog and CSV save will not work. |
| Tests (watch) | `npm test` | |
| Single test file | `npm test -- --testPathPattern=App.test.js` | |

The Electron main entry is `public/electron.js` (referenced by `main` in `package.json`). Linting uses only the bundled CRA `eslintConfig`; there is no standalone lint script.

## Build / Distribution

| Target | Command |
|--------|---------|
| macOS | `npm run electron-build` |
| Windows | `npm run electron-build:win` |
| Linux | `npm run electron-build:linux` |

`release` / `release:win` / `release:linux` scripts publish to GitHub Releases. Before using them, replace `build.publish.owner` and `build.publish.repo` in `package.json` with your own values.

`build.fileAssociations` registers `.mdb` / `.accdb` with this app at package time. (It does not affect OS associations during development.)

## Architecture (overview)

A standard Electron three-process layout:

```
Main (public/electron.js)   ── parses with mdb-reader, holds the Buffer
      ↑ ipcMain.handle
Preload (public/preload.js) ── exposes window.electronAPI via contextBridge
      ↑ invoke
Renderer (src/)             ── React + useMdb hook owns the state
```

- `contextIsolation: true` / `nodeIntegration: false`. The renderer talks to main only through `window.electronAPI`.
- The opened MDB lives in main-process memory. When a table is selected, all of its rows are sent to the renderer in a single batch; filtering and CSV generation run in-memory in the renderer. The app is **single-window by design**.

For details, see the design docs under `docs/`:

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/component-design.md`](docs/component-design.md)
- [`docs/ipc-protocol.md`](docs/ipc-protocol.md)

> Note: parts of the design docs lag behind the code. When they conflict, treat the code as the source of truth.

## Major dependencies

- [`mdb-reader`](https://github.com/andipaetzold/mdb-reader) — parses `.mdb` / `.accdb`
- [`react`](https://react.dev/) / [`react-dom`](https://react.dev/)
- [`react-virtualized`](https://github.com/bvaughn/react-virtualized) — virtualized rendering for many rows / columns
- [`electron`](https://www.electronjs.org/) / [`electron-builder`](https://www.electron.build/)
- [`react-scripts`](https://create-react-app.dev/) (Create React App)

## License

See [LISENCE.md](LISENCE.md).

---

# MDB Viewer (日本語)

Microsoft Access の `.mdb` / `.accdb` ファイルを **読み取り専用** で閲覧する Electron + React 製のデスクトップアプリです。Access 本体をインストールしていない環境でも、テーブル構造とデータを安全に確認できます。

## 特徴

- **読み取り専用**：開いたファイルを書き換える経路を持たない設計。
- **テーブル一覧 → 行データ表示**：Access ファイルに含まれるテーブルを一覧から選んで中身を閲覧。
- **型を意識したフィルタ**：列の型に応じて、数値・日付・真偽値・文字列のそれぞれで適切な演算子を切り替え。
- **CSV エクスポート**：フィルタ適用後の結果を BOM 付き UTF-8 の CSV として保存。
- **大量行に強い表示**：[`react-virtualized`](https://github.com/bvaughn/react-virtualized) の Grid をヘッダ／ボディの 2 つ使い、`ScrollSync` で同期する仮想スクロール構成。
- **`.mdb` / `.accdb` のファイル関連付け**：パッケージビルド時に Viewer ロールとして登録（`package.json` の `build.fileAssociations`）。
- **対応 OS**：macOS / Windows / Linux。

## 必要環境

- Node.js（CRA 5 / Electron 40 が動作するバージョン。Node.js 18 以降を推奨）
- npm

## セットアップ

```bash
npm install
```

## 開発

| 用途 | コマンド | 補足 |
|------|----------|------|
| Electron + React dev server | `npm run electron-dev` | CRA を **port 13000** で起動し、`wait-on` で待機してから Electron を開きます（CRA 既定の 3000 ではありません）。 |
| ブラウザのみで React 部分を確認 | `npm start` | port 3000 で起動。ファイル選択や CSV 保存など Electron 経由の機能は動きません。 |
| テスト（watch） | `npm test` | |
| 単一テスト実行 | `npm test -- --testPathPattern=App.test.js` | |

Electron のメインエントリは `public/electron.js`（`package.json` の `main`）です。Lint は CRA 同梱の `eslintConfig` のみで、スタンドアロンの lint スクリプトはありません。

## ビルド・配布

| ターゲット | コマンド |
|-----------|---------|
| macOS | `npm run electron-build` |
| Windows | `npm run electron-build:win` |
| Linux | `npm run electron-build:linux` |

GitHub Releases へ自動アップロードする `release` / `release:win` / `release:linux` スクリプトも用意されています。利用前に `package.json` の `build.publish.owner` / `repo` をご自身のリポジトリに置き換えてください。

ビルド時、`build.fileAssociations` により `.mdb` / `.accdb` がこのアプリに関連付けられます（開発実行中の OS 関連付けには影響しません）。

## アーキテクチャ（概要）

Electron 標準の 3 プロセス構成です。

```
Main (public/electron.js)   ── mdb-reader でパース、Buffer を保持
      ↑ ipcMain.handle
Preload (public/preload.js) ── contextBridge で window.electronAPI を公開
      ↑ invoke
Renderer (src/)             ── React + useMdb フックでステート一元管理
```

- `contextIsolation: true` / `nodeIntegration: false`。Renderer は `window.electronAPI` を介してのみ Main と通信します。
- 開いた MDB は Main プロセスがメモリに保持し、選択されたテーブルの全行を一括で Renderer に転送します（フィルタ・CSV 出力は Renderer 側のインメモリ処理）。**シングルウィンドウ前提** の設計です。

詳細は `docs/` 以下の設計ドキュメントを参照してください。

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/component-design.md`](docs/component-design.md)
- [`docs/ipc-protocol.md`](docs/ipc-protocol.md)

> 注：設計ドキュメントは一部コードより古い箇所があります。食い違いが生じた場合はコードを正としてください。

## 主な使用ライブラリ

- [`mdb-reader`](https://github.com/andipaetzold/mdb-reader) — `.mdb` / `.accdb` のパース
- [`react`](https://react.dev/) / [`react-dom`](https://react.dev/)
- [`react-virtualized`](https://github.com/bvaughn/react-virtualized) — 大量行・列の仮想スクロール表示
- [`electron`](https://www.electronjs.org/) / [`electron-builder`](https://www.electron.build/)
- [`react-scripts`](https://create-react-app.dev/)（Create React App）

## ライセンス

[LISENCE.md](LISENCE.md) を参照してください。
