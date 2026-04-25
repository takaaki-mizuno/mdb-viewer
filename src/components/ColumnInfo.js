import React from 'react';
import './ColumnInfo.css';

function ColumnInfo({
  columns,
  hiddenColumns,
  onToggleColumnVisibility,
  onShowAllColumns,
  onHideAllColumns,
}) {
  const hiddenCount = columns.filter((c) => hiddenColumns.has(c.name)).length;
  const allVisible = hiddenCount === 0;
  const allHidden = columns.length > 0 && hiddenCount === columns.length;

  return (
    <div className="column-info">
      <div className="column-info-actions">
        <button
          type="button"
          className="column-info-btn"
          onClick={onShowAllColumns}
          disabled={allVisible}
        >
          すべてチェック
        </button>
        <button
          type="button"
          className="column-info-btn"
          onClick={onHideAllColumns}
          disabled={allHidden}
        >
          すべてチェック解除
        </button>
      </div>
      <table className="column-info-table">
        <thead>
          <tr>
            <th className="column-info-check-col">表示</th>
            <th>Name</th>
            <th>Type</th>
            <th>Size</th>
          </tr>
        </thead>
        <tbody>
          {columns.map((col) => {
            const visible = !hiddenColumns.has(col.name);
            return (
              <tr key={col.name}>
                <td className="column-info-check-col">
                  <input
                    type="checkbox"
                    checked={visible}
                    onChange={() => onToggleColumnVisibility(col.name)}
                  />
                </td>
                <td>{col.name}</td>
                <td>{col.type}</td>
                <td>{col.size}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default ColumnInfo;
