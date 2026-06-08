import { app, shell, BrowserWindow, ipcMain, Tray, Menu } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset' // ตรวจสอบนามสกุลไฟล์ไอคอนให้ตรงกับที่คุณมีด้วยนะครับ (.png หรือ .ico)

let tray = null

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 300,
    height: 600,
    show: false,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // ทำให้กด X แล้วซ่อน ไม่ใช่ปิดโปรแกรม
  mainWindow.on('close', (event) => {
    event.preventDefault()
    mainWindow.hide()
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  // --- ระบบ System Tray (ไอคอนมุมขวาล่าง) ---
  tray = new Tray(icon)
  const contextMenu = Menu.buildFromTemplate([
    { label: 'เปิดแอป To-Do', click: () => BrowserWindow.getAllWindows()[0].show() },
    { type: 'separator' },
    { label: 'ออกโปรแกรมถาวร', click: () => app.exit() } // ใช้ app.exit() เพื่อทำลาย process จริงๆ
  ])
  tray.setToolTip('Mascot Todo List')
  tray.setContextMenu(contextMenu)

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// --- จัดการปุ่มจากหน้า UI ---
ipcMain.on('window-minimize', () => {
  BrowserWindow.getFocusedWindow().minimize()
})

ipcMain.on('window-close', () => {
  BrowserWindow.getFocusedWindow().hide()
})

ipcMain.on('window-quit', () => {
  app.exit()
})