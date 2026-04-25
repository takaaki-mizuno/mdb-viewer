import { useState, useMemo, useCallback, useEffect } from 'react';

function getColumnCategory(type) {
  const t = (type || '').toLowerCase();
  if (['byte', 'integer', 'long', 'single', 'double', 'currency', 'numeric', 'decimal'].some(s => t.includes(s))) return 'number';
  if (t.includes('date') || t.includes('time')) return 'date';
  if (t.includes('bool')) return 'boolean';
  return 'string';
}

function applyFilters(data, filters, columns) {
  if (filters.length === 0) return data;
  return data.filter((row) =>
    filters.every((f) => {
      const raw = row[f.column];
      const col = columns.find((c) => c.name === f.column);
      const category = getColumnCategory(col?.type);

      if (category === 'number') {
        const numVal = Number(raw);
        const filterNum = Number(f.value);
        if (isNaN(filterNum)) return true;
        switch (f.operator) {
          case 'eq': return numVal === filterNum;
          case 'neq': return numVal !== filterNum;
          case 'lt': return numVal < filterNum;
          case 'gt': return numVal > filterNum;
          case 'lte': return numVal <= filterNum;
          case 'gte': return numVal >= filterNum;
          default: return true;
        }
      }

      if (category === 'date') {
        const d = new Date(raw).getTime();
        const fd = new Date(f.value).getTime();
        if (isNaN(fd)) return true;
        switch (f.operator) {
          case 'eq': return d === fd;
          case 'lt': return d < fd;
          case 'gt': return d > fd;
          case 'lte': return d <= fd;
          case 'gte': return d >= fd;
          default: return true;
        }
      }

      if (category === 'boolean') {
        const bv = String(raw).toLowerCase();
        const fv = f.value.toLowerCase();
        return bv === fv;
      }

      // string
      const strVal = String(raw ?? '').toLowerCase();
      const filterVal = f.value.toLowerCase();
      switch (f.operator) {
        case 'eq': return strVal === filterVal;
        case 'contains': return strVal.includes(filterVal);
        case 'not_contains': return !strVal.includes(filterVal);
        default: return true;
      }
    })
  );
}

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

// Convert embedded newlines to the literal 2-char sequence \n so each record
// stays on a single physical line, then RFC 4180-quote if the result still
// contains "," or '"'.
function escapeCsvField(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  const str = String(val).replace(/\r\n|\r|\n/g, '\\n');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(columns, rows) {
  const header = columns.map((c) => escapeCsvField(c.name)).join(',');
  const lines = rows.map((row) =>
    columns.map((col) => escapeCsvField(row[col.name])).join(',')
  );
  return [header, ...lines].join('\r\n');
}

export { getColumnCategory };

export function useMdb() {
  const [filePath, setFilePath] = useState(null);
  const [tableNames, setTableNames] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [columns, setColumns] = useState([]);
  const [data, setData] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState([]);
  const [sort, setSort] = useState(null);
  const [hiddenColumns, setHiddenColumns] = useState(() => new Set());

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenColumns.has(c.name)),
    [columns, hiddenColumns]
  );

  const filteredData = useMemo(() => {
    const filtered = applyFilters(data, filters, columns);
    return applySort(filtered, sort, columns);
  }, [data, filters, columns, sort]);

  const openFile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await window.electronAPI.openFileDialog();
      if (result.success) {
        setFilePath(result.filePath);
        setTableNames(result.tableNames);
        setSelectedTable(null);
        setColumns([]);
        setData([]);
        setTotalRows(0);
        setFilters([]);
        setSort(null);
        setHiddenColumns(new Set());
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const selectTable = useCallback(async (tableName) => {
    try {
      setLoading(true);
      setError(null);
      setSelectedTable(tableName);
      setFilters([]);
      setSort(null);
      setHiddenColumns(new Set());

      const [colResult, dataResult] = await Promise.all([
        window.electronAPI.getTableColumns(tableName),
        window.electronAPI.getTableData(tableName),
      ]);

      if (colResult.success) setColumns(colResult.columns);
      if (dataResult.success) {
        setData(dataResult.data);
        setTotalRows(dataResult.totalRows);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const addFilter = useCallback((filter) => {
    setFilters((prev) => [...prev, { ...filter, id: Date.now() }]);
  }, []);

  const removeFilter = useCallback((id) => {
    setFilters((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters([]);
  }, []);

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

  const toggleColumnVisibility = useCallback((columnName) => {
    setHiddenColumns((prev) => {
      const next = new Set(prev);
      if (next.has(columnName)) {
        next.delete(columnName);
      } else {
        next.add(columnName);
        setFilters((fs) => fs.filter((f) => f.column !== columnName));
        setSort((s) => (s?.column === columnName ? null : s));
      }
      return next;
    });
  }, []);

  const showAllColumns = useCallback(() => {
    setHiddenColumns(new Set());
  }, []);

  const hideAllColumns = useCallback(() => {
    setHiddenColumns(new Set(columns.map((c) => c.name)));
    setFilters([]);
    setSort(null);
  }, [columns]);

  const exportCsv = useCallback(async () => {
    try {
      setError(null);
      const csv = buildCsv(visibleColumns, filteredData);
      const result = await window.electronAPI.saveCsvFile(csv, `${selectedTable}.csv`);
      if (!result.success && result.error) {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message);
    }
  }, [visibleColumns, filteredData, selectedTable]);

  useEffect(() => {
    if (window.electronAPI?.onMenuOpenFile) {
      window.electronAPI.onMenuOpenFile(() => {
        openFile();
      });
    }
  }, [openFile]);

  return {
    filePath,
    tableNames,
    selectedTable,
    columns,
    visibleColumns,
    hiddenColumns,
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
    toggleColumnVisibility,
    showAllColumns,
    hideAllColumns,
    exportCsv,
  };
}
