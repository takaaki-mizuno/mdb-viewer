import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AutoSizer, ScrollSync, Grid } from 'react-virtualized';
import 'react-virtualized/styles.css';
import ColumnInfo from './ColumnInfo';
import FilterBar from './FilterBar';
import './TableView.css';

const MIN_COL_WIDTH = 80;
const MAX_COL_WIDTH = 800;
const CHAR_WIDTH = 8;
const CELL_PADDING = 24;
const SAMPLE_ROWS = 100;
const HEADER_HEIGHT = 35;
const ROW_HEIGHT = 30;

function computeAutoWidths(columns, data) {
  return columns.map((col) => {
    let maxLen = col.name.length;
    const sampleSize = Math.min(data.length, SAMPLE_ROWS);
    for (let i = 0; i < sampleSize; i++) {
      const val = data[i]?.[col.name];
      if (val != null) maxLen = Math.max(maxLen, String(val).length);
    }
    return Math.max(MIN_COL_WIDTH, Math.min(MAX_COL_WIDTH, maxLen * CHAR_WIDTH + CELL_PADDING));
  });
}

function TableView({
  columns, visibleColumns, hiddenColumns,
  data, tableName, totalRows,
  filters, onAddFilter, onRemoveFilter, onClearFilters,
  onExportCsv,
  sort, onToggleSort,
  onToggleColumnVisibility, onShowAllColumns, onHideAllColumns,
}) {
  const [showColumnInfo, setShowColumnInfo] = useState(false);
  const [colWidths, setColWidths] = useState(() => computeAutoWidths(visibleColumns, data));
  const headerGridRef = useRef(null);
  const bodyGridRef = useRef(null);
  const bodyScrollElRef = useRef(null);

  useEffect(() => {
    setColWidths(computeAutoWidths(visibleColumns, data));
  }, [visibleColumns, data]);

  useEffect(() => {
    headerGridRef.current?.recomputeGridSize();
    bodyGridRef.current?.recomputeGridSize();
  }, [colWidths]);

  // ボディGridのスクロールDOM要素を取得
  useEffect(() => {
    if (bodyGridRef.current) {
      bodyScrollElRef.current = bodyGridRef.current._scrollingContainer;
    }
  });

  // ヘッダ上のwheel/swipeをボディに転送
  const handleHeaderWheel = useCallback((e) => {
    const el = bodyScrollElRef.current;
    if (!el) return;
    if (e.deltaX !== 0) {
      el.scrollLeft += e.deltaX;
      e.preventDefault();
    } else if (e.shiftKey && e.deltaY !== 0) {
      el.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, []);

  const getColumnWidth = useCallback(({ index }) => colWidths[index] || 150, [colWidths]);

  const handleResizeStart = useCallback((e, colIndex) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = colWidths[colIndex];

    const onMove = (ev) => {
      const newWidth = Math.max(MIN_COL_WIDTH, Math.min(MAX_COL_WIDTH, startWidth + ev.clientX - startX));
      setColWidths((prev) => {
        const next = [...prev];
        next[colIndex] = newWidth;
        return next;
      });
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [colWidths]);

  const headerCellRenderer = useCallback(({ columnIndex, key, style }) => {
    const col = visibleColumns[columnIndex];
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
  }, [visibleColumns, handleResizeStart, sort, onToggleSort]);

  const bodyCellRenderer = useCallback(({ columnIndex, rowIndex, key, style }) => {
    const col = visibleColumns[columnIndex];
    const val = data[rowIndex]?.[col.name];
    const text = String(val ?? '');
    return (
      <div
        key={key}
        style={style}
        className={`tv-body-cell ${rowIndex % 2 === 0 ? 'tv-row-even' : 'tv-row-odd'}`}
      >
        <span title={text}>{text}</span>
      </div>
    );
  }, [visibleColumns, data]);

  return (
    <div className="table-view">
      <div className="table-view-header">
        <h2>
          {tableName}
          {filters.length > 0 && (
            <span className="table-view-count">
              {data.length} / {totalRows} 件
            </span>
          )}
        </h2>
        <div className="table-view-actions">
          <button className="table-view-btn" onClick={onExportCsv}>
            CSV出力{filters.length > 0 ? ` (${data.length}件)` : ''}
          </button>
          <button
            className="table-view-btn"
            onClick={() => setShowColumnInfo(!showColumnInfo)}
          >
            {showColumnInfo ? 'データ表示' : 'カラム情報'}
          </button>
        </div>
      </div>
      <FilterBar
        columns={visibleColumns}
        filters={filters}
        onAddFilter={onAddFilter}
        onRemoveFilter={onRemoveFilter}
        onClearFilters={onClearFilters}
      />
      {showColumnInfo ? (
        <ColumnInfo
          columns={columns}
          hiddenColumns={hiddenColumns}
          onToggleColumnVisibility={onToggleColumnVisibility}
          onShowAllColumns={onShowAllColumns}
          onHideAllColumns={onHideAllColumns}
        />
      ) : visibleColumns.length === 0 ? (
        <div className="table-view-empty">
          表示するカラムが選択されていません。「カラム情報」から表示したいカラムを選択してください。
        </div>
      ) : (
        <div className="table-view-grid">
          <AutoSizer>
            {({ width, height }) => (
              <ScrollSync>
                {({ onScroll, scrollLeft }) => (
                  <div style={{ width, height }}>
                    <div onWheel={handleHeaderWheel}>
                      <Grid
                        ref={headerGridRef}
                        className="tv-header-grid"
                        width={width}
                        height={HEADER_HEIGHT}
                        columnCount={visibleColumns.length}
                        columnWidth={getColumnWidth}
                        rowCount={1}
                        rowHeight={HEADER_HEIGHT}
                        scrollLeft={scrollLeft}
                        cellRenderer={headerCellRenderer}
                        overscanColumnCount={5}
                        style={{ overflow: 'hidden' }}
                      />
                    </div>
                    <Grid
                      ref={bodyGridRef}
                      className="tv-body-grid"
                      width={width}
                      height={height - HEADER_HEIGHT}
                      columnCount={visibleColumns.length}
                      columnWidth={getColumnWidth}
                      rowCount={data.length}
                      rowHeight={ROW_HEIGHT}
                      onScroll={onScroll}
                      cellRenderer={bodyCellRenderer}
                      overscanColumnCount={5}
                      overscanRowCount={10}
                    />
                  </div>
                )}
              </ScrollSync>
            )}
          </AutoSizer>
        </div>
      )}
    </div>
  );
}

export default TableView;
