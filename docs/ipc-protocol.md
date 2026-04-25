# IPC 通信プロトコル

## 概要

MDB Viewer では、Renderer Process (React) と Main Process (Electron) の間の通信に Electron の IPC (Inter-Process Communication) メカニズムを使用します。すべての通信は `ipcRenderer.invoke` / `ipcMain.handle` パターン（双方向非同期通信）で行われます。

## チャンネル定義

### `open-file-dialog`

ファイル選択ダイアログを表示し、選択された MDB/ACCDB ファイルを開きます。

**リクエスト:** 引数なし

**レスポンス（成功時）:**
```json
{
  "success": true,
  "filePath": "/path/to/database.mdb",
  "tableNames": ["Table1", "Table2", "Table3"]
}
```

**レスポンス（失敗時）:**
```json
{
  "success": false,
  "error": "エラーメッセージ"
}
```

**備考:**
- ダイアログでキャンセルした場合も `success: false` を返す
- ファイルフィルタは `.mdb` および `.accdb` 拡張子

---

### `get-table-names`

現在開いているファイルのテーブル名一覧を取得します。

**リクエスト:** 引数なし

**レスポンス（成功時）:**
```json
{
  "success": true,
  "tableNames": ["Customers", "Orders", "Products"]
}
```

**レスポンス（失敗時）:**
```json
{
  "success": false,
  "error": "エラーメッセージ"
}
```

---

### `get-table-columns`

指定されたテーブルのカラム定義（メタデータ）を取得します。

**リクエスト:**
| 引数 | 型 | 説明 |
|------|-----|------|
| `tableName` | `string` | テーブル名 |

**レスポンス（成功時）:**
```json
{
  "success": true,
  "columns": [
    { "name": "ID", "type": "Long Integer", "size": 4 },
    { "name": "Name", "type": "Text", "size": 255 },
    { "name": "Email", "type": "Text", "size": 255 }
  ]
}
```

**レスポンス（失敗時）:**
```json
{
  "success": false,
  "error": "エラーメッセージ"
}
```

---

### `get-table-data`

指定されたテーブルのデータを取得します。オフセットとリミットによるページングに対応しています。

**リクエスト:**
| 引数 | 型 | デフォルト | 説明 |
|------|-----|-----------|------|
| `tableName` | `string` | (必須) | テーブル名 |
| `rowOffset` | `number` | `undefined` | 取得開始行のオフセット |
| `rowLimit` | `number` | `undefined` | 取得行数の上限 |

**レスポンス（成功時）:**
```json
{
  "success": true,
  "data": [
    { "ID": 1, "Name": "Alice", "Email": "alice@example.com" },
    { "ID": 2, "Name": "Bob", "Email": "bob@example.com" }
  ],
  "totalRows": 1000
}
```

**レスポンス（失敗時）:**
```json
{
  "success": false,
  "error": "エラーメッセージ"
}
```

---

## エラーハンドリング

すべての IPC チャンネルハンドラーは `try-catch` でラップされており、例外発生時は統一されたエラーレスポンス形式を返します。

**統一エラーレスポンス形式:**
```json
{
  "success": false,
  "error": "エラーの説明文字列"
}
```

**エラーハンドリングの方針:**
- Main Process 側で発生したすべての例外をキャッチ
- エラーメッセージは `error.message` から取得
- Renderer Process 側では `success` フラグを確認してエラー処理を実施
- エラー発生時は `useMdb` フックの `error` ステートに格納し、UI に表示

---

## バイナリデータの変換

MDB ファイルにはバイナリ型（OLE Object、Binary など）のカラムが含まれる場合があります。バイナリデータはそのまま Renderer Process に送信すると問題が生じるため、以下の変換ルールを適用します。

**変換ルール:**
- `Buffer` 型のデータは文字列 `[Binary: N bytes]` に変換される
- `N` は元のバイナリデータのバイト数

**例:**
```
元データ: <Buffer 89 50 4e 47 0d 0a 1a 0a ...> (1024 bytes)
変換後:   "[Binary: 1024 bytes]"
```

**変換の適用タイミング:**
- `get-table-data` チャンネルのレスポンス生成時に、データの各フィールドを走査して変換を実施
