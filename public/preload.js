const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
  getTableNames: () => ipcRenderer.invoke('get-table-names'),
  getTableColumns: (tableName) => ipcRenderer.invoke('get-table-columns', tableName),
  getTableData: (tableName) => ipcRenderer.invoke('get-table-data', tableName),
  saveCsvFile: (csv, defaultName) => ipcRenderer.invoke('save-csv-file', csv, defaultName),
  onMenuOpenFile: (callback) => ipcRenderer.on('menu-open-file', callback),
});
