import React, { useState, useMemo } from 'react';
import { getColumnCategory } from '../hooks/useMdb';
import './FilterBar.css';

const OPERATORS = {
  string: [
    { value: 'contains', label: '部分一致' },
    { value: 'eq', label: '完全一致' },
    { value: 'not_contains', label: '含まない' },
  ],
  number: [
    { value: 'eq', label: '=' },
    { value: 'neq', label: '!=' },
    { value: 'lt', label: '<' },
    { value: 'gt', label: '>' },
    { value: 'lte', label: '<=' },
    { value: 'gte', label: '>=' },
  ],
  date: [
    { value: 'eq', label: '=' },
    { value: 'lt', label: '<' },
    { value: 'gt', label: '>' },
    { value: 'lte', label: '<=' },
    { value: 'gte', label: '>=' },
  ],
  boolean: [
    { value: 'eq', label: '=' },
  ],
};

function getOperatorLabel(category, operator) {
  const ops = OPERATORS[category] || OPERATORS.string;
  const op = ops.find((o) => o.value === operator);
  return op ? op.label : operator;
}

function FilterBar({ columns, filters, onAddFilter, onRemoveFilter, onClearFilters }) {
  const [selectedColumn, setSelectedColumn] = useState('');
  const [selectedOperator, setSelectedOperator] = useState('');
  const [filterValue, setFilterValue] = useState('');

  const currentCategory = useMemo(() => {
    const col = columns.find((c) => c.name === selectedColumn);
    return getColumnCategory(col?.type);
  }, [columns, selectedColumn]);

  const operators = useMemo(() => {
    return OPERATORS[currentCategory] || OPERATORS.string;
  }, [currentCategory]);

  const handleColumnChange = (e) => {
    setSelectedColumn(e.target.value);
    setSelectedOperator('');
    setFilterValue('');
  };

  const handleAdd = () => {
    if (!selectedColumn || !selectedOperator || filterValue === '') return;
    onAddFilter({
      column: selectedColumn,
      operator: selectedOperator,
      value: filterValue,
    });
    setFilterValue('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleAdd();
  };

  return (
    <div className="filter-bar">
      <div className="filter-form">
        <select
          className="filter-select"
          value={selectedColumn}
          onChange={handleColumnChange}
        >
          <option value="">カラム...</option>
          {columns.map((col) => (
            <option key={col.name} value={col.name}>{col.name}</option>
          ))}
        </select>

        <select
          className="filter-select filter-select-op"
          value={selectedOperator}
          onChange={(e) => setSelectedOperator(e.target.value)}
          disabled={!selectedColumn}
        >
          <option value="">条件...</option>
          {operators.map((op) => (
            <option key={op.value} value={op.value}>{op.label}</option>
          ))}
        </select>

        {currentCategory === 'boolean' ? (
          <select
            className="filter-input"
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            disabled={!selectedOperator}
          >
            <option value="">値...</option>
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        ) : (
          <input
            className="filter-input"
            type={currentCategory === 'date' ? 'date' : 'text'}
            placeholder="値..."
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!selectedOperator}
          />
        )}

        <button
          className="filter-btn filter-btn-add"
          onClick={handleAdd}
          disabled={!selectedColumn || !selectedOperator || filterValue === ''}
        >
          追加
        </button>

        {filters.length > 0 && (
          <button className="filter-btn filter-btn-clear" onClick={onClearFilters}>
            全クリア
          </button>
        )}
      </div>

      {filters.length > 0 && (
        <div className="filter-tags">
          {filters.map((f) => {
            const col = columns.find((c) => c.name === f.column);
            const category = getColumnCategory(col?.type);
            return (
              <span key={f.id} className="filter-tag">
                <span className="filter-tag-col">{f.column}</span>
                <span className="filter-tag-op">{getOperatorLabel(category, f.operator)}</span>
                <span className="filter-tag-val">{f.value}</span>
                <button className="filter-tag-remove" onClick={() => onRemoveFilter(f.id)}>
                  &times;
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default FilterBar;
