import React from 'react';
import './StatusBar.css';

function StatusBar({ filePath, rowCount, filteredCount, columnCount, visibleColumnCount }) {
  const columnText =
    visibleColumnCount != null && visibleColumnCount < columnCount
      ? `${visibleColumnCount} / ${columnCount} カラム`
      : `${columnCount} カラム`;
  return (
    <div className="status-bar">
      <span className="status-bar-left">
        {filePath || 'ファイルが開かれていません'}
      </span>
      <span className="status-bar-right">
        {filePath && (
          filteredCount != null
            ? `${filteredCount} / ${rowCount} 行 (フィルタ中) / ${columnText}`
            : `${rowCount} 行 / ${columnText}`
        )}
      </span>
    </div>
  );
}

export default StatusBar;
