
const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 390,
    height: 844,
    useContentSize: true,
    minWidth: 360,
    minHeight: 640,
    resizable: true,
    maximizable: false,
    fullscreenable: false,
    title: 'SkyMarket',
    autoHideMenuBar: true,
    backgroundColor: '#dfe6e3',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  if (app.isPackaged) {
    mainWindow.loadFile(
      path.join(__dirname, '../dist/index.html')
    );
  } else {
mainWindow.loadURL('http://127.0.0.1:8443');
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
