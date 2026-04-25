# テーブルカラムソート機能 設計書

- 作成日: 2026-04-24
- 対象: `mdb-viewer` の TableView でカラムヘッダクリックによるソートを可能にする

## 目的

MDBファイルを閲覧中、ユーザーがカラムヘッダをクリックするだけで該当カラムでソート表示できるようにする。どのカラムでソートされているかをヘッダの色とテキスト記号で明示する。

## 要件

### 機能要件

1. **ヘッダクリックでソート**
   - 未ソート状態 or 別カラムがソート中の状態で、あるカラムのヘッダをクリック → そのカラムで**昇順 (asc)** ソート
   - 既に昇順ソート中のカラムを再度クリック → **降順 (desc)** に切替
   - 既に降順ソート中のカラムを再度クリック → 昇順に戻る (2状態ループ、ソート解除状態は持たない)
   - 別のカラムをクリックした場合、現在のソートは自動解除され、新カラムが昇順になる

2. **視覚的フィードバック**
   - ソート中のカラムヘッダは背景色を変えて識別できるようにする
   - カラム名の横に昇順「▲」または降順「▼」を表示する

3. **フィルタとの組合せ**
   - フィルタとソートは共存する。適用順序は **フィルタ → ソート**
   - CSV出力はフィルタ+ソート適用後のデータを出力する (既存の `filteredData` がソート後になるため、CSV出力の実装変更は不要)
   - 表示件数 (`N / M 件`) もフィルタ後の件数のまま (ソートでは件数は変わらない)

4. **リセット条件**
   - テーブルを切り替えたとき、ソート状態はリセットされる
   - ファイルを新しく開いたとき、ソート状態はリセットされる

### 非機能要件

- 現状のインメモリ処理方針を踏襲 (全行ロード済みのデータに対してクライアント側でソート)
- 大量行 (数十万行) でも UI がブロックされない程度のパフォーマンス。`Array.prototype.sort` の単純呼び出しで十分と想定。
- 既存のリサイズハンドル操作との競合を起こさないこと。

## 型ごとのソート比較ルール

`src/hooks/useMdb.js` の `getColumnCategory(type)` が返すカテゴリに応じて比較方法を切り替える。

| カテゴリ | 比較方法 |
|----------|----------|
| `number` | `Number(value)` に変換し、数値として比較。`NaN` は末尾へ |
| `date`   | `new Date(value).getTime()` で比較。無効な日付は末尾へ |
| `boolean`| `String(value).toLowerCase()` の文字列比較 |
| `string` | `String(value).localeCompare(...)` (日本語も自然順) |

**null / undefined / 空文字の扱い:** 昇順・降順いずれでも**常にリストの末尾**に並べる。

## アーキテクチャ

### データ層 — `src/hooks/useMdb.js`

**State 追加:**

```js
const [sort, setSort] = useState(null);
// null: 未ソート
// { column: string, direction: 'asc' | 'desc' }
```

**比較関数 (モジュール内部):**

`direction` は比較結果に **符号 (sign)** として掛ける。`reverse()` を使うと、空値 (null/undefined/'') を「常に末尾」に寄せる意図が降順のときに崩れる (末尾→先頭に反転してしまう) ため、空値判定を direction と独立に処理する形で実装する。

```js
function compareByCategory(a, b, category) {
  // a, b はいずれも空値ではないことが保証される前提
  if (category === 'number') {
    const na = Number(a), nb = Number(b);
    const aNaN = Number.isNaN(na), bNaN = Number.isNaN(nb);
    if (aNaN && bNaN) return 0;
    if (aNaN) return 1;      // NaN は末尾
    if (bNaN) return -1;
    return na - nb;
  }
  if (category === 'date') {
    const da = new Date(a).getTime(), db = new Date(b).getTime();
    const aNaN = Number.isNaN(da), bNaN = Number.isNaN(db);
    if (aNaN && bNaN) return 0;
    if (aNaN) return 1;      // 無効日付は末尾
    if (bNaN) return -1;
    return da - db;
  }
  if (category === 'boolean') {
    return String(a).toLowerCase().localeCompare(String(b).toLowerCase());
  }
  // string
  return String(a).localeCompare(String(b));
}

function applySort(data, sort, columns) {
  if (!sort) return data;
  const col = columns.find(c => c.name === sort.column);
  if (!col) return data;  // ソート対象カラムが見つからないケース (防御的)
  const category = getColumnCategory(col.type);
  const sign = sort.direction === 'desc' ? -1 : 1;
  return [...data].sort((a, b) => {
    const av = a[sort.column];
    const bv = b[sort.column];
    const aEmpty = av === null || av === undefined || av === '';
    const bEmpty = bv === null || bv === undefined || bv === '';
    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1;   // direction に関わらず常に末尾
    if (bEmpty) return -1;
    return sign * compareByCategory(av, bv, category);
  });
}
```

**派生データ:**

既存の `filteredData` を差し替え、フィルタ後 → ソート後のデータを返すようにする。

```js
const filteredData = useMemo(() => {
  const filtered = applyFilters(data, filters, columns);
  return applySort(filtered, sort, columns);
}, [data, filters, columns, sort]);
```

既存の `filteredData` を参照している箇所 (CSV出力、件数表示) は変更不要。

**トグル関数:**

```js
const toggleSort = useCallback((columnName) => {
  setSort(prev => {
    if (!prev || prev.column !== columnName) return { column: columnName, direction: 'asc' };
    return { column: columnName, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
  });
}, []);
```

**リセットタイミング:**

- `openFile` 内: 他のリセット処理 (filters, columns 等) と同じ場所で `setSort(null)`
- `selectTable` 内: 他のリセット処理 (`setFilters([])`) の直後で `setSort(null)`

**Export 追加:**

- `sort` (状態)
- `toggleSort` (関数)

### 表示層 — `src/components/TableView.js`

**新規 Props:**

- `sort: { column, direction } | null`
- `onToggleSort: (columnName: string) => void`

**ヘッダセル変更:**

```jsx
const isSorted = sort?.column === col.name;
const direction = isSorted ? sort.direction : null;

<div
  key={key}
  style={style}
  className={`tv-header-cell ${isSorted ? 'tv-header-cell-sorted' : ''}`}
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
```

**クリックとリサイズの競合回避:**

- リサイズハンドルは `onMouseDown` で `preventDefault` + グローバルマウスリスナーを張るため、通常は `click` イベントが発火しない
- 保険として `tv-resize-handle` 自身に `onClick={(e) => e.stopPropagation()}` を付け、ヘッダセルの `onClick` が反応しないようにする

**headerCellRenderer の `useCallback` 依存配列に `sort` と `onToggleSort` を追加。**

### 仲介層 — `src/App.js`

`useMdb()` から `sort` と `toggleSort` を取り出し、`TableView` に渡す (薄い pass-through)。

### スタイル — `src/components/TableView.css`

**追加/変更するルール:**

```css
.tv-header-cell {
  cursor: pointer;               /* 追加 */
  /* ... 既存のスタイル ... */
}

.tv-header-cell:hover {
  background: #3d3d54;           /* クリック可能性を示唆 */
}

.tv-header-cell-sorted {
  background: #2d4a3e;           /* 既存アクセント色 #7ee787 を落ち着かせた色 */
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

## エラーハンドリング

- ソート対象カラムが `columns` に存在しない場合 (テーブル切替タイミングの race 等)、`applySort` が元データをそのまま返す
- 比較関数は例外を投げない (`null` ガード、`NaN` を末尾扱いで吸収)

## テスト観点

現状アプリ固有のテストは未整備だが、以下は手動で動作確認する:

1. **昇順・降順・再昇順の遷移** — 同カラムを3回連続クリックして asc → desc → asc となること
2. **カラム切替** — 別カラムをクリックすると新カラムが asc になり、前のカラムのインジケータが消えること
3. **型別ソート** — number/date/string/boolean の各カラムで妥当な順序になること
4. **null/空文字の末尾配置** — 昇順・降順のいずれでも空値が末尾に集まること
5. **フィルタとの組合せ** — フィルタを適用した状態でもソートが効くこと
6. **CSV出力** — ソート後の順序でCSVが出力されること
7. **テーブル切替** — 別テーブルを選択するとソート状態が消えること
8. **リサイズハンドルとの非競合** — ヘッダ右端のリサイズ操作でソートがトリガされないこと

## スコープ外

- 複数カラムソート (今回は単一カラムのみ)
- ソート解除状態 (元順に戻す) — 2状態ループ運用
- サーバ/メイン側でのソート — クライアント (Renderer) 側でインメモリソート
- ドキュメント更新 (`documents/component-design.md` 等) — 既存ドキュメントがコードより古い旨が CLAUDE.md に明記されているため、別タスクで扱う
