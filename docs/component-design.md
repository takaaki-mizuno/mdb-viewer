# コンポーネント設計

## コンポーネント一覧

### App.js

アプリケーションのルートコンポーネント。全体のレイアウトと状態管理を担当します。

- **レイアウト**: CSS Grid を使用 (`grid-template-columns: 250px 1fr`)
  - 左側: サイドバー (250px 固定幅)
  - 右側: メインエリア (残りの領域)
- **状態管理**: `useMdb` カスタムフックを使用して MDB データの状態を一元管理
- **条件分岐**: ファイル未選択時は `WelcomeScreen`、選択時は `TableView` を表示

```
┌──────────┬──────────────────────────────┐
│          │                              │
│ Sidebar  │   WelcomeScreen              │
│          │   または                      │
│          │   ColumnInfo + TableView     │
│          │                              │
├──────────┴──────────────────────────────┤
│              StatusBar                   │
└─────────────────────────────────────────┘
```

---

### Sidebar.js

テーブル名の一覧をリスト表示するサイドバーコンポーネント。

| Props | 型 | 説明 |
|-------|-----|------|
| `tableNames` | `string[]` | テーブル名の配列 |
| `selectedTable` | `string \| null` | 現在選択中のテーブル名 |
| `onSelectTable` | `(tableName: string) => void` | テーブル選択時のコールバック |

**機能:**
- テーブル名のリスト表示
- 選択中テーブルのハイライト表示
- クリックによるテーブル選択

---

### TableView.js

テーブルデータを仮想スクロールで表示するメインコンポーネント。

| Props | 型 | 説明 |
|-------|-----|------|
| `columns` | `Array<{name, type, size}>` | カラム定義の配列 |
| `data` | `object[]` | テーブルデータの配列 |
| `tableName` | `string` | 表示中のテーブル名 |

**機能:**
- `react-virtualized` の `Table` / `Column` コンポーネントを使用
- `AutoSizer` による親コンテナへの自動フィット
- 仮想スクロールによる大量データの効率的レンダリング
- カラムヘッダーの表示

---

### ColumnInfo.js

カラムのメタデータ（名前・型・サイズ）を表形式で表示するコンポーネント。

| Props | 型 | 説明 |
|-------|-----|------|
| `columns` | `Array<{name, type, size}>` | カラム定義の配列 |
| `visible` | `boolean` | 表示/非表示の状態 |
| `onToggle` | `() => void` | 表示トグルのコールバック |

**機能:**
- カラムメタデータ（name, type, size）の表形式表示
- 表示/非表示のトグル機能
- テーブルのスキーマ情報の確認用途

---

### WelcomeScreen.js

ファイルが未選択の状態で表示される初期画面コンポーネント。

| Props | 型 | 説明 |
|-------|-----|------|
| `onOpenFile` | `() => void` | ファイルを開くボタンのコールバック |

**機能:**
- アプリケーションの初期画面表示
- 「ファイルを開く」ボタンの提供
- ファイル選択ダイアログの呼び出しトリガー

---

### StatusBar.js

画面下部に表示されるステータスバーコンポーネント。

| Props | 型 | 説明 |
|-------|-----|------|
| `filePath` | `string \| null` | 開いているファイルのパス |
| `rowCount` | `number` | 表示中テーブルの行数 |
| `columnCount` | `number` | 表示中テーブルのカラム数 |

**機能:**
- 現在開いているファイルパスの表示
- テーブルの行数表示
- テーブルのカラム数表示

---

## カスタムフック

### useMdb.js

MDB ファイルのデータ管理と IPC 通信を担当するカスタムフック。

**管理する状態:**

| State | 型 | 初期値 | 説明 |
|-------|-----|--------|------|
| `filePath` | `string \| null` | `null` | 開いているファイルのパス |
| `tableNames` | `string[]` | `[]` | テーブル名一覧 |
| `selectedTable` | `string \| null` | `null` | 選択中のテーブル名 |
| `columns` | `Array<{name, type, size}>` | `[]` | 選択中テーブルのカラム定義 |
| `data` | `object[]` | `[]` | 選択中テーブルのデータ |
| `totalRows` | `number` | `0` | 選択中テーブルの総行数 |
| `loading` | `boolean` | `false` | データ読み込み中フラグ |
| `error` | `string \| null` | `null` | エラーメッセージ |

**提供する関数:**
- `openFile()`: ファイル選択ダイアログを開き、MDB ファイルを読み込む
- `selectTable(tableName)`: テーブルを選択し、カラム情報とデータを取得する

**IPC 通信フロー:**
1. `openFile()` → `open-file-dialog` チャンネル → ファイルパスとテーブル名一覧を取得
2. `selectTable()` → `get-table-columns` チャンネル → カラム情報を取得
3. `selectTable()` → `get-table-data` チャンネル → テーブルデータを取得

---

## CSS 設計方針

- **コンポーネント単位の CSS**: 各コンポーネントに対応する CSS ファイルを配置 (`ComponentName.css`)
- **ダークテーマ基調**: 背景色に暗色系、テキストに明色系を採用
- **CSS Grid / Flexbox**: レイアウトには CSS Grid と Flexbox を使用
- **命名規則**: コンポーネント名をプレフィックスとしたクラス名 (例: `.sidebar-container`, `.table-view-wrapper`)
