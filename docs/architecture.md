# アーキテクチャ概要

## プロジェクト概要

MDB Viewer は、Microsoft Access の MDB/ACCDB ファイルを読み取り専用で閲覧するためのクロスプラットフォームデスクトップアプリケーションです。Electron をベースに構築されており、Windows / macOS / Linux 上で動作します。

## 技術スタック

| 技術 | バージョン | 用途 |
|------|-----------|------|
| Electron | 40.x | デスクトップアプリケーションフレームワーク |
| React | 19.x | UI レンダリング |
| mdb-reader | 3.x | MDB/ACCDB ファイルの読み込み・パース |
| react-virtualized | 9.x | 大量行の仮想スクロール表示 |

## プロセス構成

MDB Viewer は Electron の標準的なマルチプロセスアーキテクチャに従います。

```
┌─────────────────────────────────────────────────┐
│                  Main Process                    │
│                (public/electron.js)              │
│                                                  │
│  - ファイルシステムアクセス                        │
│  - MDB 読み込み (mdb-reader)                     │
│  - IPC ハンドラー                                │
│  - ネイティブメニュー管理                         │
├─────────────────────────────────────────────────┤
│              Preload Script                      │
│             (public/preload.js)                  │
│                                                  │
│  - contextBridge で限定的 API のみ公開            │
│  - ipcRenderer.invoke のラッパー                  │
├─────────────────────────────────────────────────┤
│             Renderer Process                     │
│                 (React)                          │
│                                                  │
│  - App.js (メインレイアウト)                      │
│  - components/ (UI コンポーネント群)              │
│  - hooks/ (カスタムフック)                        │
└─────────────────────────────────────────────────┘
```

### Main Process (public/electron.js)

メインプロセスはアプリケーションのバックエンドとして機能します。

- **ファイルシステムアクセス**: `dialog.showOpenDialog` によるファイル選択、`fs.readFileSync` によるファイル読み込み
- **MDB 読み込み**: `mdb-reader` ライブラリを使用して MDB/ACCDB ファイルをパース
- **IPC ハンドラー**: `ipcMain.handle` で Renderer Process からのリクエストを処理
- **ネイティブメニュー**: アプリケーションメニューの構築と管理

### Preload Script (public/preload.js)

Preload スクリプトは Main Process と Renderer Process の間のブリッジとして機能します。

- `contextBridge.exposeInMainWorld` を使用して、安全な API のみを Renderer Process に公開
- `window.electronAPI` オブジェクトとして公開される

### Renderer Process (React)

React アプリケーションとして構築された UI レイヤーです。

- **App.js**: アプリケーション全体のレイアウトと状態管理
- **components/**: 個別の UI コンポーネント群
- **hooks/**: IPC 通信やデータ管理のカスタムフック

## セキュリティモデル

Electron のセキュリティベストプラクティスに従い、以下の設定を適用しています。

| 設定 | 値 | 説明 |
|------|-----|------|
| `contextIsolation` | `true` | Renderer Process のコンテキストを分離 |
| `nodeIntegration` | `false` | Renderer Process での Node.js API 直接使用を禁止 |

これにより、Renderer Process から直接 Node.js API やファイルシステムにアクセスすることはできず、Preload スクリプトで明示的に公開された API のみが利用可能です。

## ファイル構成

```
mdb-viewer/
├── public/
│   ├── electron.js          # Main Process エントリーポイント
│   ├── preload.js           # Preload スクリプト
│   └── index.html           # HTML テンプレート
├── src/
│   ├── App.js               # メインアプリケーションコンポーネント
│   ├── App.css              # メインレイアウトスタイル
│   ├── components/
│   │   ├── Sidebar.js       # テーブル一覧サイドバー
│   │   ├── Sidebar.css
│   │   ├── TableView.js     # テーブルデータ表示
│   │   ├── TableView.css
│   │   ├── ColumnInfo.js    # カラムメタデータ表示
│   │   ├── ColumnInfo.css
│   │   ├── WelcomeScreen.js # 初期画面
│   │   ├── WelcomeScreen.css
│   │   ├── StatusBar.js     # ステータスバー
│   │   └── StatusBar.css
│   ├── hooks/
│   │   └── useMdb.js        # MDB データ管理フック
│   └── index.js             # React エントリーポイント
├── documents/                # 設計ドキュメント
├── package.json
└── README.md
```
