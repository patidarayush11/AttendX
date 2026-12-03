const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron')
const path = require('path')
const fs = require('fs')
const isDev = !app.isPackaged

// Initialize database
const db = require('./database')

let mainWindow

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    fullscreen: false,
    kiosk: false,
    frame: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    icon: path.join(__dirname, '../assets/icon.png'),
    backgroundColor: '#0f172a',
  })

  // Remove menu bar in production
  if (!isDev) {
    Menu.setApplicationMenu(null)
  }

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }



  // Window can be resized and minimized naturally

  // F12 shortcut: send event to renderer to open admin panel
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12' && input.type === 'keyDown') {
      mainWindow.webContents.send('admin:open')
    }
    // Dev: F11 toggle fullscreen
    if (isDev && input.key === 'F11' && input.type === 'keyDown') {
      mainWindow.setFullScreen(!mainWindow.isFullScreen())
    }
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ──────────────────────────────────────────
// IPC: Settings
// ──────────────────────────────────────────

ipcMain.handle('settings:get', (event, key) => {
  return db.getSetting(key)
})

ipcMain.handle('settings:set', (event, key, value) => {
  return db.setSetting(key, value)
})

ipcMain.handle('settings:verifyPIN', (event, pin) => {
  return db.verifyPIN(pin)
})

ipcMain.handle('settings:setPIN', (event, pin) => {
  return db.setPIN(pin)
})

ipcMain.handle('settings:isSetupComplete', () => {
  return db.isSetupComplete()
})

ipcMain.handle('settings:factoryReset', () => {
  return db.factoryReset()
})

// ──────────────────────────────────────────
// IPC: Employees
// ──────────────────────────────────────────

ipcMain.handle('employees:getAll', (event, includeInactive) => {
  return db.getAllEmployees(includeInactive)
})

ipcMain.handle('employees:add', (event, data) => {
  return db.addEmployee(data)
})

ipcMain.handle('employees:update', (event, id, data) => {
  return db.updateEmployee(id, data)
})

ipcMain.handle('employees:deactivate', (event, id) => {
  return db.deactivateEmployee(id)
})

ipcMain.handle('employees:reactivate', (event, id) => {
  return db.reactivateEmployee(id)
})

ipcMain.handle('employees:verifyPin', (event, employeeId, pin) => {
  return db.verifyEmployeePIN(employeeId, pin)
})

// ──────────────────────────────────────────
// IPC: Attendance
// ──────────────────────────────────────────

ipcMain.handle('attendance:clockIn', (event, employeeId) => {
  return db.clockIn(employeeId)
})

ipcMain.handle('attendance:clockOut', (event, employeeId) => {
  return db.clockOut(employeeId)
})

ipcMain.handle('attendance:getToday', () => {
  return db.getTodayAttendance()
})

ipcMain.handle('attendance:getMissingClockouts', () => {
  return db.getMissingClockouts()
})

ipcMain.handle('attendance:getByRange', (event, startDate, endDate, employeeId) => {
  return db.getAttendanceByRange(startDate, endDate, employeeId)
})

ipcMain.handle('attendance:addManual', (event, data) => {
  return db.addManualAttendance(data)
})

ipcMain.handle('attendance:manualEdit', (event, recordId, data) => {
  return db.manualEditAttendance(recordId, data)
})

ipcMain.handle('attendance:deleteRecord', (event, recordId) => {
  return db.deleteAttendanceRecord(recordId)
})

ipcMain.handle('attendance:clearOld', (event, beforeDate) => {
  return db.clearOldRecords(beforeDate)
})

ipcMain.handle('attendance:getMonthlySummary', (event, year, month) => {
  return db.getMonthlySummary(year, month)
})

// ──────────────────────────────────────────
// IPC: Task Logs
// ──────────────────────────────────────────

ipcMain.handle('taskLogs:add', (event, employeeId, description, date) => {
  return db.addTaskLog(employeeId, description, date)
})

ipcMain.handle('taskLogs:getByRange', (event, startDate, endDate, employeeId) => {
  return db.getTaskLogsByRange(startDate, endDate, employeeId)
})

ipcMain.handle('taskLogs:getForDate', (event, employeeId, date) => {
  return db.getTaskLogsForDate(employeeId, date)
})

ipcMain.handle('taskLogs:delete', (event, id) => {
  return db.deleteTaskLog(id)
})

// ──────────────────────────────────────────
// IPC: Leaves
// ──────────────────────────────────────────

ipcMain.handle('leaves:getBalance', (event, employeeId) => {
  return db.getLeaveBalance(employeeId)
})

ipcMain.handle('leaves:setBalance', (event, employeeId, totalLeaves) => {
  return db.setLeaveBalance(employeeId, totalLeaves)
})

ipcMain.handle('leaves:apply', (event, employeeId, startDate, endDate, reason) => {
  return db.applyLeave(employeeId, startDate, endDate, reason)
})

ipcMain.handle('leaves:getEmployeeRequests', (event, employeeId) => {
  return db.getEmployeeLeaveRequests(employeeId)
})

ipcMain.handle('leaves:getAllRequests', (event, statusFilter) => {
  return db.getAllLeaveRequests(statusFilter)
})

ipcMain.handle('leaves:updateRequestStatus', (event, requestId, status) => {
  return db.updateLeaveRequestStatus(requestId, status)
})

// ──────────────────────────────────────────
// IPC: Holidays
// ──────────────────────────────────────────

ipcMain.handle('holidays:getAll', () => {
  return db.getPublicHolidays()
})

ipcMain.handle('holidays:add', (event, date, name) => {
  return db.addPublicHoliday(date, name)
})

ipcMain.handle('holidays:delete', (event, id) => {
  return db.deletePublicHoliday(id)
})

// ──────────────────────────────────────────
// IPC: Export
// ──────────────────────────────────────────

ipcMain.handle('export:toCSV', async (event, records, filename) => {
  const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Records',
    defaultPath: path.join(app.getPath('documents'), filename || 'export.csv'),
    filters: [{ name: 'CSV Files', extensions: ['csv'] }],
  })

  if (canceled || !filePath) return { success: false, message: 'Export cancelled' }

  try {
    if (!records || records.length === 0) {
      fs.writeFileSync(filePath, '', 'utf8')
      return { success: true, filePath }
    }
    const headers = Object.keys(records[0])
    const rows = records.map(r =>
      headers.map(h => `"${(r[h] ?? '').toString().replace(/"/g, '""')}"`).join(',')
    )
    const csv = [headers.join(','), ...rows].join('\n')
    fs.writeFileSync(filePath, csv, 'utf8')
    return { success: true, filePath }
  } catch (err) {
    return { success: false, message: err.message }
  }
})
