import React from 'react';
import './Sidebar.css';

function Sidebar({ tableNames, selectedTable, onSelectTable }) {
  return (
    <div className="sidebar">
      <div className="sidebar-header">テーブル一覧</div>
      <ul className="sidebar-list">
        {tableNames.map((name) => (
          <li
            key={name}
            className={`sidebar-item${selectedTable === name ? ' active' : ''}`}
            onClick={() => onSelectTable(name)}
          >
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Sidebar;
