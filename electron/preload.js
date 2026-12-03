const { contextBridge, ipcRenderer } = require('electron')

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Settings
  settings: {
    get: (key) => ipcRenderer.invoke('settings:get', key),
    set: (key, value) => ipcRenderer.invoke('settings:set', key, value),
    verifyPIN: (pin) => ipcRenderer.invoke('settings:verifyPIN', pin),
    setPIN: (pin) => ipcRenderer.invoke('settings:setPIN', pin),
    isSetupComplete: () => ipcRenderer.invoke('settings:isSetupComplete'),
    factoryReset: () => ipcRenderer.invoke('settings:factoryReset'),
  },

  // Employees
  employees: {
    getAll: (includeInactive) => ipcRenderer.invoke('employees:getAll', includeInactive),
    add: (data) => ipcRenderer.invoke('employees:add', data),
    update: (id, data) => ipcRenderer.invoke('employees:update', id, data),
    deactivate: (id) => ipcRenderer.invoke('employees:deactivate', id),
    reactivate: (id) => ipcRenderer.invoke('employees:reactivate', id),
    verifyPin: (employeeId, pin) => ipcRenderer.invoke('employees:verifyPin', employeeId, pin),
  },

  // Attendance
  attendance: {
    clockIn: (employeeId) => ipcRenderer.invoke('attendance:clockIn', employeeId),
    clockOut: (employeeId) => ipcRenderer.invoke('attendance:clockOut', employeeId),
    getToday: () => ipcRenderer.invoke('attendance:getToday'),
    getMissingClockouts: () => ipcRenderer.invoke('attendance:getMissingClockouts'),
    getByRange: (startDate, endDate, employeeId) =>
      ipcRenderer.invoke('attendance:getByRange', startDate, endDate, employeeId),
    addManual: (data) => ipcRenderer.invoke('attendance:addManual', data),
    manualEdit: (recordId, data) => ipcRenderer.invoke('attendance:manualEdit', recordId, data),
    deleteRecord: (recordId) => ipcRenderer.invoke('attendance:deleteRecord', recordId),
    clearOld: (beforeDate) => ipcRenderer.invoke('attendance:clearOld', beforeDate),
    getMonthlySummary: (year, month) => ipcRenderer.invoke('attendance:getMonthlySummary', year, month),
  },

  // Export
  export: {
    toCSV: (records, filename) => ipcRenderer.invoke('export:toCSV', records, filename),
  },

  // Task Logs
  taskLogs: {
    add: (employeeId, description, date) => ipcRenderer.invoke('taskLogs:add', employeeId, description, date),
    getByRange: (startDate, endDate, employeeId) => ipcRenderer.invoke('taskLogs:getByRange', startDate, endDate, employeeId),
    getForDate: (employeeId, date) => ipcRenderer.invoke('taskLogs:getForDate', employeeId, date),
    delete: (id) => ipcRenderer.invoke('taskLogs:delete', id),
  },

  // Leaves
  leaves: {
    getBalance: (employeeId) => ipcRenderer.invoke('leaves:getBalance', employeeId),
    setBalance: (employeeId, totalLeaves) => ipcRenderer.invoke('leaves:setBalance', employeeId, totalLeaves),
    apply: (employeeId, startDate, endDate, reason) => ipcRenderer.invoke('leaves:apply', employeeId, startDate, endDate, reason),
    getEmployeeRequests: (employeeId) => ipcRenderer.invoke('leaves:getEmployeeRequests', employeeId),
    getAllRequests: (statusFilter) => ipcRenderer.invoke('leaves:getAllRequests', statusFilter),
    updateRequestStatus: (requestId, status) => ipcRenderer.invoke('leaves:updateRequestStatus', requestId, status),
  },

  // Holidays
  holidays: {
    getAll: () => ipcRenderer.invoke('holidays:getAll'),
    add: (date, name) => ipcRenderer.invoke('holidays:add', date, name),
    delete: (id) => ipcRenderer.invoke('holidays:delete', id),
  },

  // Listen for admin:open event (from F12 key)
  onAdminOpen: (callback) => {
    ipcRenderer.on('admin:open', callback)
    return () => ipcRenderer.removeListener('admin:open', callback)
  },
})
