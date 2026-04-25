# テーブルカラムソート機能 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** TableView のカラムヘッダクリックでソート (asc ⇄ desc ループ、別カラムで切替) を可能にし、ソート中カラムを色+▲/▼で識別できるようにする。

**Architecture:** `useMdb` フックに `sort` state とソート適用ロジックを追加し、既存の `filteredData` をフィルタ後→ソート後に差し替える。`TableView` はヘッダセルに onClick を付け、`sort` / `onToggleSort` props を受け取ってインジケータを表示する。比較関数は `getColumnCategory` の分類 (number/date/boolean/string) ごとに処理を切替え、null/undefined/空文字は direction に関わらず常に末尾に並べる (reverse ではなく sign を比較結果に乗算する実装)。

**Tech Stack:** React (CRA), react-virtualized, Electron (メインは無関係 — Renderer 側のみ)

**参照:** [設計書](../specs/2026-04-24-table-column-sorting-design.md)

**Note on testing/commits:**
- 本プロジェクトにはアプリ固有の自動テストが無い (CRA ボイラープレートの `src/App.test.js` のみ)。新しいテスト基盤は今回の範囲外とし、各タスクの最後に **手動動作確認ステップ** を置く。
- **各タスクの最後で git commit は行わない** (プロジェクトの方針: ユーザーがコミットタイミングを管理)。ステージングもしない。実装者はファイル編集のみ行い、完了報告する。

---

## ファイル構成

| 区分 | パス | 責務 |
|------|------|------|
| Modify | `src/hooks/useMdb.js` | `sort` state, `compareByCategory` / `applySort` helper, `toggleSort`, リセット処理, export 追加 |
| Modify | `src/App.js` | `sort` / `toggleSort` を `useMdb()` から受け取り `TableView` に流す |
| Modify | `src/components/TableView.js` | `sort` / `onToggleSort` props を受取り、ヘッダセル onClick、インジケータ `▲`/`▼` 描画、resize handle stopPropagation |
| Modify | `src/components/TableView.css` | `cursor: pointer`, ソート中ヘッダ背景色, インジケータスタイル |

---

## Task 1: `useMdb.js` にソート比較関数を追加

**Files:**
- Modify: `src/hooks/useMdb.js` (既存の `applyFilters` 関数の直後、`escapeCsvField` の直前に追加)

- [ ] **Step 1: `compareByCategory` と `applySort` を追加**

`src/hooks/useMdb.js` の `applyFilters` 関数 (行 65, 閉じ `}` で終わる) の直後に以下を追加する。`escapeCsvField` の直前に配置。

```js
function compareByCategory(a, b, category) {
  if (category === 'number') {
    const na = Number(a);
    const nb = Number(b);
    const aNaN = Number.isNaN(na);
    const bNaN = Number.isNaN(nb);
    if (aNaN && bNaN) return 0;
    if (aNaN) return 1;
    if (bNaN) return -1;
    return na - nb;
  }
  if (category === 'date') {
    const da = new Date(a).getTime();
    const db = new Date(b).getTime();
    const aNaN = Number.isNaN(da);
    const bNaN = Number.isNaN(db);
    if (aNaN && bNaN) return 0;
    if (aNaN) return 1;
    if (bNaN) return -1;
    return da - db;
  }
  if (category === 'boolean') {
    return String(a).toLowerCase().localeCompare(String(b).toLowerCase());
  }
  return String(a).localeCompare(String(b));
}

function applySort(data, sort, columns) {
  if (!sort) return data;
  const col = columns.find((c) => c.name === sort.column);
  if (!col) return data;
  const category = getColumnCategory(col.type);
  const sign = sort.direction === 'desc' ? -1 : 1;
  return [...data].sort((a, b) => {
    const av = a[sort.column];
    const bv = b[sort.column];
    const aEmpty = av === null || av === undefined || av === '';
    const bEmpty = bv === null || bv === undefined || bv === '';
    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1;
    if (bEmpty) return -1;
    return sign * compareByCategory(av, bv, category);
  });
}
```

- [ ] **Step 2: 構文チェック**

Run: `npx eslint src/hooks/useMdb.js`

Expected: エラー無し (warning は既存の可能性あり)

  - もし eslint が無ければ `node -c src/hooks/useMdb.js` で構文チェック。ただし CRA は ES module なので、build で確認する: `npm start` 起動後エラーが無いこと。

---

## Task 2: `useMdb.js` に `sort` state・`toggleSort`・リセット・export を追加

**Files:**
- Modify: `src/hooks/useMdb.js`

- [ ] **Step 1: `sort` state を追加**

`src/hooks/useMdb.js` の `useMdb` 関数内、既存の `const [filters, setFilters] = useState([]);` (行 99) の直後に以下を追加:

```js
  const [sort, setSort] = useState(null);
```

- [ ] **Step 2: `filteredData` の useMemo をソート組み込み版に置き換え**

既存:

```js
  const filteredData = useMemo(
    () => applyFilters(data, filters, columns),
    [data, filters, columns]
  );
```

を以下に置き換える:

```js
  const filteredData = useMemo(() => {
    const filtered = applyFilters(data, filters, columns);
    return applySort(filtered, sort, columns);
  }, [data, filters, columns, sort]);
```

- [ ] **Step 3: `openFile` 内でソートをリセット**

`openFile` コールバック内、既存の `setFilters([]);` (行 118) の直後に以下を追加:

```js
        setSort(null);
```

- [ ] **Step 4: `selectTable` 内でソートをリセット**

`selectTable` コールバック内、既存の `setFilters([]);` (行 132) の直後に以下を追加:

```js
      setSort(null);
```

- [ ] **Step 5: `toggleSort` コールバックを追加**

既存の `clearFilters` コールバック (行 159-161) の直後に以下を追加:

```js
  const toggleSort = useCallback((columnName) => {
    setSort((prev) => {
      if (!prev || prev.column !== columnName) {
        return { column: columnName, direction: 'asc' };
      }
      return {
        column: columnName,
        direction: prev.direction === 'asc' ? 'desc' : 'asc',
      };
    });
  }, []);
```

- [ ] **Step 6: return オブジェクトに `sort` と `toggleSort` を追加**

既存の `useMdb` 末尾の return オブジェクト (行 184-201) に以下 2 プロパティを追加。配置は既存スタイルに合わせ、`filters` の直後・`exportCsv` の直前あたりが読みやすい:

```js
    sort,
    toggleSort,
```

例 (最終形の抜粋):

```js
  return {
    filePath,
    tableNames,
    selectedTable,
    columns,
    data,
    filteredData,
    totalRows,
    loading,
    error,
    filters,
    sort,
    openFile,
    selectTable,
    addFilter,
    removeFilter,
    clearFilters,
    toggleSort,
    exportCsv,
  };
```

- [ ] **Step 7: 開発サーバでビルドエラーが無いことを確認**

Run: `npm start`

Expected: CRA が port 3000 で起動し、コンパイル成功 (警告は許容、エラーは不可)。確認できたら `Ctrl+C` で停止。

---

## Task 3: `App.js` で `sort` / `toggleSort` を `TableView` に渡す

**Files:**
- Modify: `src/App.js`

- [ ] **Step 1: `useMdb()` 分割代入に `sort`, `toggleSort` を追加**

既存の分割代入 (行 10-26):

```js
  const {
    filePath,
    tableNames,
    selectedTable,
    columns,
    filteredData,
    totalRows,
    loading,
    error,
    filters,
    openFile,
    selectTable,
    addFilter,
    removeFilter,
    clearFilters,
    exportCsv,
  } = useMdb();
```

に `sort` と `toggleSort` を追加:

```js
  const {
    filePath,
    tableNames,
    selectedTable,
    columns,
    filteredData,
    totalRows,
    loading,
    error,
    filters,
    sort,
    openFile,
    selectTable,
    addFilter,
    removeFilter,
    clearFilters,
    toggleSort,
    exportCsv,
  } = useMdb();
```

- [ ] **Step 2: `TableView` の props に `sort`, `onToggleSort` を追加**

既存の `TableView` JSX (行 45-55) の props に追加:

```jsx
          <TableView
            columns={columns}
            data={filteredData}
            tableName={selectedTable}
            totalRows={totalRows}
            filters={filters}
            onAddFilter={addFilter}
            onRemoveFilter={removeFilter}
            onClearFilters={clearFilters}
            onExportCsv={exportCsv}
            sort={sort}
            onToggleSort={toggleSort}
          />
```

- [ ] **Step 3: ビルド確認**

Run: `npm start`

Expected: コンパイル成功。ブラウザで UI は既存と同じ (まだヘッダクリックは無反応)。確認したら停止。

---

## Task 4: `TableView.js` にヘッダクリックとインジケータを実装

**Files:**
- Modify: `src/components/TableView.js`

- [ ] **Step 1: 関数シグネチャに `sort`, `onToggleSort` を追加**

既存 (行 28-32):

```js
function TableView({
  columns, data, tableName, totalRows,
  filters, onAddFilter, onRemoveFilter, onClearFilters,
  onExportCsv,
}) {
```

に変更:

```js
function TableView({
  columns, data, tableName, totalRows,
  filters, onAddFilter, onRemoveFilter, onClearFilters,
  onExportCsv,
  sort, onToggleSort,
}) {
```

- [ ] **Step 2: `headerCellRenderer` を書き換え**

既存 (行 97-108):

```js
  const headerCellRenderer = useCallback(({ columnIndex, key, style }) => {
    const col = columns[columnIndex];
    return (
      <div key={key} style={style} className="tv-header-cell">
        <span className="tv-header-label" title={col.name}>{col.name}</span>
        <div
          className="tv-resize-handle"
          onMouseDown={(e) => handleResizeStart(e, columnIndex)}
        />
      </div>
    );
  }, [columns, handleResizeStart]);
```

を以下に置き換える:

```js
  const headerCellRenderer = useCallback(({ columnIndex, key, style }) => {
    const col = columns[columnIndex];
    const isSorted = sort?.column === col.name;
    const direction = isSorted ? sort.direction : null;
    return (
      <div
        key={key}
        style={style}
        className={`tv-header-cell${isSorted ? ' tv-header-cell-sorted' : ''}`}
        onClick={() => onToggleSort(col.name)}
      >
        <span className="tv-header-label" title={col.name}>{col.name}</span>
        {isSorted && (
          <span className="tv-sort-indicator">
            {direction === 'asc' ? '▲' : '▼'}
          </span>
        )}
        <div
          className="tv-resize-handle"
          onMouseDown={(e) => handleResizeStart(e, columnIndex)}
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    );
  }, [columns, handleResizeStart, sort, onToggleSort]);
```

変更ポイント:
- `isSorted` / `direction` をセルごとに判定
- ヘッダ div に `onClick={() => onToggleSort(col.name)}` と条件付きクラス付与
- ソート中のみ `.tv-sort-indicator` を描画
- resize handle に `onClick={(e) => e.stopPropagation()}` を追加 (保険)
- `useCallback` 依存配列に `sort`, `onToggleSort` を追加

- [ ] **Step 3: ビルド確認**

Run: `npm start`

Expected: コンパイル成功。ブラウザで `.mdb` を開きテーブルを選ぶと、ヘッダクリックで行順序が変わる (見た目のハイライト・矢印はまだ CSS 未適用のため地味)。

---

## Task 5: `TableView.css` にソート中スタイルを追加

**Files:**
- Modify: `src/components/TableView.css`

- [ ] **Step 1: `.tv-header-cell` に `cursor: pointer` を追加**

既存 (行 66-76):

```css
.tv-header-cell {
  display: flex;
  align-items: center;
  position: relative;
  padding: 0 12px;
  font-size: 12px;
  font-weight: 600;
  color: #e0e0e0;
  box-sizing: border-box;
  border-right: 1px solid #3d3d54;
}
```

を以下に変更 (`cursor: pointer` 追加):

```css
.tv-header-cell {
  display: flex;
  align-items: center;
  position: relative;
  padding: 0 12px;
  font-size: 12px;
  font-weight: 600;
  color: #e0e0e0;
  box-sizing: border-box;
  border-right: 1px solid #3d3d54;
  cursor: pointer;
}
```

- [ ] **Step 2: ソート中・ホバー・インジケータのスタイルを追加**

上記 `.tv-header-cell { ... }` ブロックの直後 (既存 `.tv-header-label` の直前) に以下を追加:

```css
.tv-header-cell:hover {
  background: #3d3d54;
}

.tv-header-cell-sorted {
  background: #2d4a3e;
}

.tv-header-cell-sorted:hover {
  background: #365a4a;
}

.tv-sort-indicator {
  margin-left: 6px;
  margin-right: 4px;
  font-size: 10px;
  color: #7ee787;
  flex-shrink: 0;
}
```

- [ ] **Step 3: 開発サーバで全体動作確認**

Run: `npm run electron-dev`

Expected: Electron アプリが開き、`.mdb` を読み込み → テーブルを選択 → 以下を手動確認:

  1. **昇順・降順・再昇順**: 同じカラムヘッダを3回クリック → 背景色が緑がかった色に変わり、矢印が ▲ → ▼ → ▲ と切替わる。行順序も各方向で正しい。
  2. **カラム切替**: 別カラムをクリック → 前のカラムのハイライト/矢印が消え、新カラムが ▲ 表示になる。
  3. **型別ソート**: 数値カラム、日付カラム、文字列カラムそれぞれで昇順・降順が妥当な順になる。
  4. **null/空文字の末尾**: 空値を含むカラムで、昇順・降順いずれも空値が末尾に並ぶ。
  5. **フィルタ併用**: フィルタを設定した状態でもソートが効く。
  6. **CSV出力**: 「CSV出力」で書き出したファイルがソート順になっている。
  7. **テーブル切替リセット**: サイドバーで別テーブルを選ぶと、新テーブルは未ソート状態で表示される。
  8. **リサイズ競合なし**: ヘッダ右端のリサイズハンドルをドラッグしてもソートが発動しない。

---

## Task 6: 完了報告

- [ ] **Step 1: 変更ファイル一覧を確認**

Run: `git status`

Expected: 以下 4 ファイルが modified として表示される:
- `src/hooks/useMdb.js`
- `src/App.js`
- `src/components/TableView.js`
- `src/components/TableView.css`

- [ ] **Step 2: ユーザーに完了報告**

プロジェクト方針により **git add / git commit は行わない**。ユーザーに変更内容と手動検証結果を報告し、コミット判断はユーザーに委ねる。

---

## Self-Review 済み事項

- **Spec coverage:** 設計書の要件 (1) ヘッダクリックでソート、(2) 色+▲▼、(3) フィルタ併用、(4) リセット条件、を Task 1-5 ですべてカバー。
- **Placeholder scan:** TBD / TODO / "implement later" などは無し。全ステップに具体的なコードまたはコマンド。
- **Type consistency:** `toggleSort` / `sort` の命名と `{ column, direction: 'asc'|'desc' }` 構造は全タスク間で一貫。`onToggleSort` (Props 側) と `toggleSort` (フック側) の変換は Task 3 で明示。
