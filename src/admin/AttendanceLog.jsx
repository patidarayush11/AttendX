import { useState, useEffect } from 'react'
import { format, parseISO, subDays } from 'date-fns'

function EditRecordModal({ record, onSave, onClose }) {
  const [form, setForm] = useState({
    clock_in: record.clock_in ? record.clock_in.slice(0, 16) : '',
    clock_out: record.clock_out ? record.clock_out.slice(0, 16) : '',
    notes: record.notes || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    setSaving(true)
    const result = await window.electronAPI.attendance.manualEdit(record.id, {
      clock_in: form.clock_in ? new Date(form.clock_in).toISOString() : null,
      clock_out: form.clock_out ? new Date(form.clock_out).toISOString() : null,
      notes: form.notes,
    })
    if (result.success) { onSave() } else { setError('Failed to save.'); setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-card p-8 max-w-md w-full mx-6 animate-slide-up">
        <h2 className="text-xl font-bold text-white mb-2">Edit Attendance Record</h2>
        <p className="text-white/40 text-sm mb-6">Editing record for <strong className="text-white">{record.name}</strong> on {record.date}</p>
        <div className="space-y-4">
          <div>
            <label className="label">Clock In</label>
            <input type="datetime-local" className="input-field" value={form.clock_in} onChange={e => setForm(f => ({ ...f, clock_in: e.target.value }))} />
          </div>
          <div>
            <label className="label">Clock Out</label>
            <input type="datetime-local" className="input-field" value={form.clock_out} onChange={e => setForm(f => ({ ...f, clock_out: e.target.value }))} />
          </div>
          <div>
            <label className="label">Notes (reason for edit)</label>
            <input type="text" className="input-field" placeholder="e.g. Manual correction — forgot to clock out" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          {error && <div className="px-4 py-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>}
        </div>
        <div className="flex gap-3 mt-8">
          <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : 'Save Changes'}</button>
        </div>
      </div>
    </div>
  )
}

function AddWfhModal({ employees, onSave, onClose }) {
  const [form, setForm] = useState({
    employee_id: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    clock_in: '09:00',
    clock_out: '18:00',
    notes: 'Work from home',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const toISO = (date, time) => (date && time ? new Date(`${date}T${time}`).toISOString() : null)

  const handleSave = async () => {
    if (!form.employee_id) { setError('Select an employee.'); return }
    if (!form.date) { setError('Pick a date.'); return }
    setSaving(true)
    const result = await window.electronAPI.attendance.addManual({
      employee_id: parseInt(form.employee_id),
      date: form.date,
      clock_in: toISO(form.date, form.clock_in),
      clock_out: toISO(form.date, form.clock_out),
      notes: form.notes,
      is_wfh: 1,
    })
    if (result.success) { onSave() } else { setError(result.message || 'Failed to save.'); setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-card p-8 max-w-md w-full mx-6 animate-slide-up">
        <h2 className="text-xl font-bold text-white mb-2">Add Work-From-Home Entry</h2>
        <p className="text-white/40 text-sm mb-6">Manually record in/out times for a remote work day.</p>
        <div className="space-y-4">
          <div>
            <label className="label">Employee</label>
            <select className="input-field" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
              <option value="">Select employee…</option>
              {employees.filter(e => e.is_active).map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" className="input-field" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="label">Clock In</label>
              <input type="time" className="input-field" value={form.clock_in} onChange={e => setForm(f => ({ ...f, clock_in: e.target.value }))} />
            </div>
            <div className="flex-1">
              <label className="label">Clock Out</label>
              <input type="time" className="input-field" value={form.clock_out} onChange={e => setForm(f => ({ ...f, clock_out: e.target.value }))} />
            </div>
          </div>
          <div>
            <label className="label">Notes</label>
            <input type="text" className="input-field" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          {error && <div className="px-4 py-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>}
        </div>
        <div className="flex gap-3 mt-8">
          <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : 'Add Entry'}</button>
        </div>
      </div>
    </div>
  )
}

function AddLeaveModal({ employees, onSave, onClose }) {
  const [form, setForm] = useState({
    employee_id: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    notes: 'On leave',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (!form.employee_id) { setError('Select an employee.'); return }
    if (!form.date) { setError('Pick a date.'); return }
    setSaving(true)
    const result = await window.electronAPI.attendance.addManual({
      employee_id: parseInt(form.employee_id),
      date: form.date,
      clock_in: null,
      clock_out: null,
      notes: form.notes,
      is_leave: 1,
    })
    if (result.success) { onSave() } else { setError(result.message || 'Failed to save.'); setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-card p-8 max-w-md w-full mx-6 animate-slide-up">
        <h2 className="text-xl font-bold text-white mb-2">Add Leave Entry</h2>
        <p className="text-white/40 text-sm mb-6">Mark an employee as on leave for a day.</p>
        <div className="space-y-4">
          <div>
            <label className="label">Employee</label>
            <select className="input-field" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
              <option value="">Select employee…</option>
              {employees.filter(e => e.is_active).map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" className="input-field" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
          </div>
          <div>
            <label className="label">Reason / Notes</label>
            <input type="text" className="input-field" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
          </div>
          {error && <div className="px-4 py-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>}
        </div>
        <div className="flex gap-3 mt-8">
          <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : 'Add Entry'}</button>
        </div>
      </div>
    </div>
  )
}

export default function AttendanceLog() {
  const [records, setRecords] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(false)
  const [editRecord, setEditRecord] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [showAddWfh, setShowAddWfh] = useState(false)
  const [showAddLeave, setShowAddLeave] = useState(false)
  const [filters, setFilters] = useState({
    startDate: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    employeeId: '',
  })

  useEffect(() => {
    window.electronAPI.employees.getAll(true).then(setEmployees)
  }, [])

  const loadRecords = async () => {
    setLoading(true)
    const data = await window.electronAPI.attendance.getByRange(
      filters.startDate,
      filters.endDate,
      filters.employeeId ? parseInt(filters.employeeId) : null
    )
    setRecords(data)
    setLoading(false)
  }

  useEffect(() => { loadRecords() }, [])

  const handleExport = async () => {
    const exportData = records.map(r => ({
      name: r.name,
      employee_id: r.emp_id_string,
      department: r.department,
      date: r.date,
      clock_in: r.clock_in ? format(parseISO(r.clock_in), 'yyyy-MM-dd HH:mm:ss') : '',
      clock_out: r.clock_out ? format(parseISO(r.clock_out), 'yyyy-MM-dd HH:mm:ss') : '',
      hours_worked: r.hours_worked || '',
      work_mode: r.is_leave ? 'Leave' : r.is_wfh ? 'WFH' : 'Office',
      notes: r.notes || '',
    }))
    await window.electronAPI.export.toCSV(exportData, `attendance_${filters.startDate}_to_${filters.endDate}.csv`)
  }

  const handleDeleteRecord = async (id) => {
    await window.electronAPI.attendance.deleteRecord(id)
    setDeleteConfirm(null)
    loadRecords()
  }

  const formatTime = (iso) => {
    if (!iso) return '—'
    try { return format(parseISO(iso), 'h:mm a') } catch { return iso }
  }

  return (
    <div className="flex-1 overflow-hidden flex flex-col p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Attendance Log</h1>
          <p className="text-white/40 text-sm mt-1">{records.length} records found</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowAddWfh(true)} className="btn-ghost flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add WFH Entry
          </button>
          <button onClick={() => setShowAddLeave(true)} className="btn-ghost flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z" />
            </svg>
            Add Leave
          </button>
          <button onClick={handleExport} className="btn-primary flex items-center gap-2" disabled={records.length === 0}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-6 flex gap-4 items-end">
        <div className="flex-1">
          <label className="label text-xs">From Date</label>
          <input type="date" className="input-field py-2 text-sm" value={filters.startDate} onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))} />
        </div>
        <div className="flex-1">
          <label className="label text-xs">To Date</label>
          <input type="date" className="input-field py-2 text-sm" value={filters.endDate} onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))} />
        </div>
        <div className="flex-1">
          <label className="label text-xs">Employee</label>
          <select className="input-field py-2 text-sm" value={filters.employeeId} onChange={e => setFilters(f => ({ ...f, employeeId: e.target.value }))}>
            <option value="">All Employees</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <button onClick={loadRecords} className="btn-primary py-2 px-6 text-sm">Search</button>
      </div>

      {/* Table */}
      <div className="glass-card overflow-x-auto flex-1 flex flex-col">
        <div className="overflow-y-auto flex-1">
          <table className="w-full min-w-[700px]">
            <thead className="sticky top-0 bg-slate-900/90 backdrop-blur-sm">
              <tr className="border-b border-white/10">
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Employee</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Clock In</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Clock Out</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Hours</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-10 text-white/30 text-sm">Loading records...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-white/30 text-sm">No records found for this range</td></tr>
              ) : (
                records.map(rec => (
                  <tr key={rec.id} className={`hover:bg-white/3 transition-colors ${rec.is_missing_clockout ? 'bg-amber-500/5' : ''}`}>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-white text-sm font-medium flex items-center gap-2">
                          {rec.name}
                          {rec.is_wfh ? <span className="px-1.5 py-0.5 rounded-md bg-purple-500/20 border border-purple-500/30 text-purple-300 text-[10px] font-semibold uppercase tracking-wide">WFH</span> : null}
                          {rec.is_leave ? <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10px] font-semibold uppercase tracking-wide">Leave</span> : null}
                        </p>
                        <p className="text-white/30 text-xs">{rec.department || ''}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-white/60 text-sm">{rec.date}</td>
                    <td className="px-4 py-3 text-emerald-400 text-sm font-mono">{formatTime(rec.clock_in)}</td>
                    <td className="px-4 py-3 text-blue-400 text-sm font-mono">{formatTime(rec.clock_out)}</td>
                    <td className="px-4 py-3 text-white/60 text-sm">{rec.hours_worked ? `${rec.hours_worked}h` : '—'}</td>
                    <td className="px-4 py-3">
                      {rec.is_leave
                        ? <span className="status-in">🌴 On Leave</span>
                        : rec.is_missing_clockout
                          ? <span className="status-missing">⚠ Missing Clock-out</span>
                          : rec.is_open
                            ? <span className="status-out"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Still In</span>
                            : <span className="status-in">✓ Complete</span>
                      }
                      {rec.notes && <span className="ml-2 text-xs text-indigo-400" title={rec.notes}>📝</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => setEditRecord(rec)} className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white/60 hover:text-white transition-all">Edit</button>
                        <button onClick={() => setDeleteConfirm(rec)} className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-xs text-red-400 transition-all">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddWfh && (
        <AddWfhModal employees={employees} onSave={() => { setShowAddWfh(false); loadRecords() }} onClose={() => setShowAddWfh(false)} />
      )}

      {showAddLeave && (
        <AddLeaveModal employees={employees} onSave={() => { setShowAddLeave(false); loadRecords() }} onClose={() => setShowAddLeave(false)} />
      )}

      {editRecord && (
        <EditRecordModal record={editRecord} onSave={() => { setEditRecord(null); loadRecords() }} onClose={() => setEditRecord(null)} />
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-8 max-w-sm w-full mx-6 text-center">
            <div className="text-4xl mb-4">🗑️</div>
            <h3 className="text-xl font-bold text-white mb-2">Delete Record?</h3>
            <p className="text-white/50 text-sm mb-6">This will permanently delete the attendance record for <strong className="text-white">{deleteConfirm.name}</strong> on {deleteConfirm.date}.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => handleDeleteRecord(deleteConfirm.id)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
