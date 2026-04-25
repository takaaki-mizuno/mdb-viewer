import React from 'react';
import { useMdb } from './hooks/useMdb';
import Sidebar from './components/Sidebar';
import TableView from './components/TableView';
import WelcomeScreen from './components/WelcomeScreen';
import StatusBar from './components/StatusBar';
import './App.css';

function App() {
  const {
    filePath,
    tableNames,
    selectedTable,
    columns,
    visibleColumns,
    hiddenColumns,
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
    toggleColumnVisibility,
    showAllColumns,
    hideAllColumns,
    exportCsv,
  } = useMdb();

  return (
    <div className={`app${filePath ? ' has-sidebar' : ''}`}>
      {filePath && (
        <Sidebar
          tableNames={tableNames}
          selectedTable={selectedTable}
          onSelectTable={selectTable}
        />
      )}
      <main className="main-content">
        {loading && <div className="loading-overlay">読み込み中...</div>}
        {error && <div className="error-message">{error}</div>}
        {!filePath ? (
          <WelcomeScreen onOpenFile={openFile} />
        ) : !selectedTable ? (
          <div className="no-table-selected">テーブルを選択してください</div>
        ) : (
          <TableView
            columns={columns}
            visibleColumns={visibleColumns}
            hiddenColumns={hiddenColumns}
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
            onToggleColumnVisibility={toggleColumnVisibility}
            onShowAllColumns={showAllColumns}
            onHideAllColumns={hideAllColumns}
          />
        )}
      </main>
      <StatusBar
        filePath={filePath}
        rowCount={totalRows}
        filteredCount={filters.length > 0 ? filteredData.length : null}
        columnCount={columns.length}
        visibleColumnCount={visibleColumns.length}
      />
    </div>
  );
}

export default App;
