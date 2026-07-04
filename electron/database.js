const Database = require('better-sqlite3')
const path = require('path')
const { app } = require('electron')
const bcrypt = require('bcryptjs')

// ──────────────────────────────────────────
// Database initialization
// ──────────────────────────────────────────

const dbPath = path.join(app.getPath('userData'), 'attendance.db')
const db = new Database(dbPath)

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    employee_id TEXT UNIQUE,
    department TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    clock_in TEXT,
    clock_out TEXT,
    date TEXT,
    notes TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS task_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (employee_id) REFERENCES employees(id)
  );

  CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
  CREATE INDEX IF NOT EXISTS idx_attendance_employee ON attendance(employee_id);
  CREATE INDEX IF NOT EXISTS idx_task_logs_date ON task_logs(date);
  CREATE INDEX IF NOT EXISTS idx_task_logs_employee ON task_logs(employee_id);
`)

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────

function nowISO() {
  return new Date().toISOString()
}

function todayDate() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function calcHours(clockIn, clockOut) {
  if (!clockIn || !clockOut) return null
  const ms = new Date(clockOut) - new Date(clockIn)
  const hours = ms / (1000 * 60 * 60)
  return Math.round(hours * 100) / 100
}

// ──────────────────────────────────────────
// Settings
// ──────────────────────────────────────────

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
  return row ? row.value : null
}

function setSetting(key, value) {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value)
  return true
}

function setPIN(plainPin) {
  const hash = bcrypt.hashSync(plainPin, 10)
  setSetting('admin_pin', hash)
  return true
}

function verifyPIN(plainPin) {
  const hash = getSetting('admin_pin')
  if (!hash) return false
  return bcrypt.compareSync(plainPin, hash)
}

function isSetupComplete() {
  const pin = getSetting('admin_pin')
  const company = getSetting('company_name')
  return !!(pin && company)
}

// ──────────────────────────────────────────
// Employees
// ──────────────────────────────────────────

function getAllEmployees(includeInactive = false) {
  if (includeInactive) {
    return db.prepare('SELECT * FROM employees ORDER BY name ASC').all()
  }
  return db.prepare('SELECT * FROM employees WHERE is_active = 1 ORDER BY name ASC').all()
}

function addEmployee(data) {
  const { name, employee_id, department } = data
  try {
    const result = db.prepare(
      'INSERT INTO employees (name, employee_id, department) VALUES (?, ?, ?)'
    ).run(name, employee_id || null, department || null)
    return { success: true, id: result.lastInsertRowid }
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return { success: false, message: 'Employee ID already exists' }
    }
    return { success: false, message: err.message }
  }
}

function updateEmployee(id, data) {
  const { name, employee_id, department } = data
  try {
    db.prepare(
      'UPDATE employees SET name = ?, employee_id = ?, department = ? WHERE id = ?'
    ).run(name, employee_id || null, department || null, id)
    return { success: true }
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return { success: false, message: 'Employee ID already exists' }
    }
    return { success: false, message: err.message }
  }
}

function deactivateEmployee(id) {
  db.prepare('UPDATE employees SET is_active = 0 WHERE id = ?').run(id)
  return { success: true }
}

function reactivateEmployee(id) {
  db.prepare('UPDATE employees SET is_active = 1 WHERE id = ?').run(id)
  return { success: true }
}

// ──────────────────────────────────────────
// Attendance
// ──────────────────────────────────────────

function clockIn(employeeId) {
  const today = todayDate()

  // Check if already clocked in today without clocking out
  const existing = db.prepare(
    'SELECT * FROM attendance WHERE employee_id = ? AND date = ? AND clock_out IS NULL ORDER BY id DESC LIMIT 1'
  ).get(employeeId, today)

  if (existing) {
    return { success: false, message: 'Already clocked in. Please clock out first.' }
  }

  const now = nowISO()
  const result = db.prepare(
    'INSERT INTO attendance (employee_id, clock_in, date) VALUES (?, ?, ?)'
  ).run(employeeId, now, today)

  return { success: true, timestamp: now, recordId: result.lastInsertRowid }
}

function clockOut(employeeId) {
  // Find the most recent open clock-in record (no clock_out) — could be from previous day (overnight)
  const record = db.prepare(
    'SELECT * FROM attendance WHERE employee_id = ? AND clock_out IS NULL ORDER BY id DESC LIMIT 1'
  ).get(employeeId)

  if (!record) {
    return { success: false, message: 'No active clock-in found. Please clock in first.' }
  }

  const now = nowISO()
  const hoursWorked = calcHours(record.clock_in, now)

  db.prepare(
    'UPDATE attendance SET clock_out = ? WHERE id = ?'
  ).run(now, record.id)

  return { success: true, timestamp: now, hoursWorked, recordId: record.id }
}

function getTodayAttendance() {
  const today = todayDate()
  return db.prepare(`
    SELECT a.*, e.name, e.employee_id AS emp_id_string, e.department
    FROM attendance a
    JOIN employees e ON a.employee_id = e.id
    WHERE a.date = ?
    ORDER BY a.clock_in ASC
  `).all(today)
}

function getAttendanceByRange(startDate, endDate, employeeId) {
  let query = `
    SELECT a.*, e.name, e.employee_id AS emp_id_string, e.department
    FROM attendance a
    JOIN employees e ON a.employee_id = e.id
    WHERE a.date >= ? AND a.date <= ?
  `
  const params = [startDate, endDate]

  if (employeeId) {
    query += ' AND a.employee_id = ?'
    params.push(employeeId)
  }

  query += ' ORDER BY a.date DESC, a.clock_in DESC'

  const rows = db.prepare(query).all(...params)

  // Add computed hours_worked
  return rows.map(r => ({
    ...r,
    hours_worked: calcHours(r.clock_in, r.clock_out),
    is_missing_clockout: !r.clock_out,
  }))
}

function manualEditAttendance(recordId, data) {
  const { clock_in, clock_out, notes } = data
  const hoursWorked = calcHours(clock_in, clock_out)

  db.prepare(
    'UPDATE attendance SET clock_in = ?, clock_out = ?, notes = ? WHERE id = ?'
  ).run(clock_in || null, clock_out || null, notes || null, recordId)

  return { success: true, hoursWorked }
}

function deleteAttendanceRecord(recordId) {
  db.prepare('DELETE FROM attendance WHERE id = ?').run(recordId)
  return { success: true }
}

function clearOldRecords(beforeDate) {
  const result = db.prepare('DELETE FROM attendance WHERE date < ?').run(beforeDate)
  return { success: true, deleted: result.changes }
}

function getMonthlySummary(year, month) {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const endDate = `${year}-${String(month).padStart(2, '0')}-31`

  const rows = db.prepare(`
    SELECT
      e.id,
      e.name,
      e.employee_id,
      e.department,
      COUNT(DISTINCT a.date) AS days_present,
      SUM(
        CASE
          WHEN a.clock_out IS NOT NULL
          THEN (julianday(a.clock_out) - julianday(a.clock_in)) * 24
          ELSE 0
        END
      ) AS total_hours
    FROM employees e
    LEFT JOIN attendance a ON e.id = a.employee_id AND a.date BETWEEN ? AND ?
    WHERE e.is_active = 1
    GROUP BY e.id
    ORDER BY e.name ASC
  `).all(startDate, endDate)

  return rows.map(r => ({
    ...r,
    total_hours: Math.round((r.total_hours || 0) * 100) / 100,
  }))
}

// ──────────────────────────────────────────
// Export module
// ──────────────────────────────────────────

// ──────────────────────────────────────────
// Task Logs
// ──────────────────────────────────────────

function addTaskLog(employeeId, description, date) {
  const logDate = date || todayDate()
  const result = db.prepare(
    'INSERT INTO task_logs (employee_id, date, description) VALUES (?, ?, ?)'
  ).run(employeeId, logDate, description)
  return { success: true, id: result.lastInsertRowid }
}

function getTaskLogsByRange(startDate, endDate, employeeId) {
  let query = `
    SELECT t.*, e.name, e.employee_id AS emp_id_string, e.department
    FROM task_logs t
    JOIN employees e ON t.employee_id = e.id
    WHERE t.date >= ? AND t.date <= ?
  `
  const params = [startDate, endDate]
  if (employeeId) {
    query += ' AND t.employee_id = ?'
    params.push(employeeId)
  }
  query += ' ORDER BY t.date DESC, t.created_at DESC'
  return db.prepare(query).all(...params)
}

function getTaskLogsForDate(employeeId, date) {
  return db.prepare(
    'SELECT * FROM task_logs WHERE employee_id = ? AND date = ? ORDER BY created_at ASC'
  ).all(employeeId, date)
}

function deleteTaskLog(id) {
  db.prepare('DELETE FROM task_logs WHERE id = ?').run(id)
  return { success: true }
}

function factoryReset() {
  db.exec(`
    DELETE FROM attendance;
    DELETE FROM employees;
    DELETE FROM task_logs;
    DELETE FROM settings;
  `)
  return { success: true }
}

module.exports = {
  getSetting,
  setSetting,
  setPIN,
  verifyPIN,
  isSetupComplete,
  getAllEmployees,
  addEmployee,
  updateEmployee,
  deactivateEmployee,
  reactivateEmployee,
  clockIn,
  clockOut,
  getTodayAttendance,
  getAttendanceByRange,
  manualEditAttendance,
  deleteAttendanceRecord,
  clearOldRecords,
  getMonthlySummary,
  addTaskLog,
  getTaskLogsByRange,
  getTaskLogsForDate,
  deleteTaskLog,
  factoryReset,
}
