const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const MdbReader = require('mdb-reader').default;

let mainWindow = null;
let currentMdb = null;
let currentFilePath = null;

function getAppIconPath() {
  return path.join(__dirname, '..', 'assets', 'icon.png');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: getAppIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:13000');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../build/index.html'));
  }
}

// IPC Handlers

ipcMain.handle('open-file-dialog', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: 'Access Database', extensions: ['mdb', 'accdb'] },
      ],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { success: false };
    }

    const filePath = result.filePaths[0];
    const buffer = fs.readFileSync(filePath);
    currentMdb = new MdbReader(buffer);
    currentFilePath = filePath;

    const tableNames = currentMdb.getTableNames({ normalTables: true, systemTables: false, linkedTables: false });

    return { success: true, filePath, tableNames };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-table-names', async () => {
  try {
    if (!currentMdb) {
      return { success: false, error: 'No file open' };
    }
    const tableNames = currentMdb.getTableNames({ normalTables: true, systemTables: false, linkedTables: false });
    return { success: true, tableNames };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-table-columns', async (_event, tableName) => {
  try {
    if (!currentMdb) {
      return { success: false, error: 'No file open' };
    }
    const table = currentMdb.getTable(tableName);
    const columns = table.getColumns().map((col) => ({
      name: col.name,
      type: col.type,
      size: col.size,
    }));
    return { success: true, columns };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-table-data', async (_event, tableName) => {
  try {
    if (!currentMdb) {
      return { success: false, error: 'No file open' };
    }
    const table = currentMdb.getTable(tableName);
    const rows = table.getData();
    const data = rows.map((row) => {
      const converted = {};
      for (const [key, value] of Object.entries(row)) {
        if (value instanceof Buffer || value instanceof Uint8Array) {
          converted[key] = `[Binary: ${value.length} bytes]`;
        } else if (value instanceof Date) {
          converted[key] = value.toISOString();
        } else if (value === null || value === undefined) {
          converted[key] = '';
        } else {
          converted[key] = value;
        }
      }
      return converted;
    });
    return { success: true, data, totalRows: data.length };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('save-csv-file', async (_event, csv, defaultName) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName || 'export.csv',
      filters: [{ name: 'CSV', extensions: ['csv'] }],
    });
    if (result.canceled) {
      return { success: false };
    }
    fs.writeFileSync(result.filePath, '\uFEFF' + csv, 'utf8');
    return { success: true, filePath: result.filePath };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// Menu

function createMenu() {
  const isMac = process.platform === 'darwin';

  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Open...',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            if (mainWindow) {
              mainWindow.webContents.send('menu-open-file');
            }
          },
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// App events

app.whenReady().then(() => {
  if (process.platform === 'darwin') {
    app.dock.setIcon(getAppIconPath());
  }

  createMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
