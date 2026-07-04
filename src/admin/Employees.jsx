import { useState, useEffect } from 'react'

const DEPARTMENTS = ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance', 'Operations', 'Design', 'Support', 'Management', 'Other']

function EmployeeModal({ employee, onSave, onClose }) {
  const [form, setForm] = useState({
    name: employee?.name || '',
    employee_id: employee?.employee_id || '',
    department: employee?.department || '',
    pin: employee?.pin || '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!form.name.trim()) { setError('Name is required.'); return }
    setSaving(true)
    setError('')
    let result
    if (employee) {
      result = await window.electronAPI.employees.update(employee.id, form)
    } else {
      result = await window.electronAPI.employees.add(form)
    }
    if (result.success) {
      onSave()
    } else {
      setError(result.message || 'Failed to save employee.')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-card p-8 max-w-md w-full mx-6 animate-slide-up">
        <h2 className="text-xl font-bold text-white mb-6">
          {employee ? 'Edit Employee' : 'Add New Employee'}
        </h2>
        <div className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. John Smith"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              autoFocus
            />
          </div>
          <div>
            <label className="label">Employee ID</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. EMP001"
              value={form.employee_id}
              onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">PIN</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. 1234"
              value={form.pin}
              onChange={e => setForm(f => ({ ...f, pin: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Department / Role</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Engineering"
              list="dept-list"
              value={form.department}
              onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
            />
            <datalist id="dept-list">
              {DEPARTMENTS.map(d => <option key={d} value={d} />)}
            </datalist>
          </div>
          {error && (
            <div className="px-4 py-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>
          )}
        </div>
        <div className="flex gap-3 mt-8">
          <button onClick={onClose} className="btn-ghost flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">
            {saving ? 'Saving...' : employee ? 'Save Changes' : 'Add Employee'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Employees() {
  const [employees, setEmployees] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [editEmployee, setEditEmployee] = useState(null)
  const [showInactive, setShowInactive] = useState(false)
  const [confirmDeactivate, setConfirmDeactivate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const loadEmployees = async () => {
    const emps = await window.electronAPI.employees.getAll(showInactive)
    setEmployees(emps)
    setLoading(false)
  }

  useEffect(() => { loadEmployees() }, [showInactive])

  const handleDeactivate = async (emp) => {
    await window.electronAPI.employees.deactivate(emp.id)
    setConfirmDeactivate(null)
    loadEmployees()
  }

  const handleReactivate = async (id) => {
    await window.electronAPI.employees.reactivate(id)
    loadEmployees()
  }

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    (e.employee_id || '').toLowerCase().includes(search.toLowerCase()) ||
    (e.department || '').toLowerCase().includes(search.toLowerCase())
  )

  const getInitials = (name) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  const avatarColors = ['from-violet-500 to-indigo-500', 'from-indigo-500 to-cyan-500', 'from-emerald-500 to-teal-500', 'from-amber-500 to-orange-500', 'from-pink-500 to-rose-500', 'from-cyan-500 to-blue-500']

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Employees</h1>
          <p className="text-white/40 text-sm mt-1">{employees.filter(e => e.is_active).length} active employees</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-white/50 cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={e => setShowInactive(e.target.checked)}
              className="rounded border-white/20 bg-white/10"
            />
            Show deactivated
          </label>
          <button onClick={() => { setEditEmployee(null); setShowModal(true) }} className="btn-primary flex items-center gap-2">
            <span className="text-lg">+</span> Add Employee
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
        </svg>
        <input type="text" className="input-field pl-9 py-2.5 text-sm" placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Employee Table */}
      <div className="glass-card overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead>
            <tr className="border-b border-white/10">
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Employee</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">ID</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Department</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">PIN Auth</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-10 text-white/30 text-sm">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-10 text-white/30 text-sm">No employees found</td></tr>
            ) : (
              filtered.map(emp => (
                <tr key={emp.id} className={`hover:bg-white/3 transition-colors ${!emp.is_active ? 'opacity-50' : ''}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${avatarColors[emp.id % avatarColors.length]} flex items-center justify-center text-xs font-bold text-white flex-shrink-0`}>
                        {getInitials(emp.name)}
                      </div>
                      <span className="text-white font-medium text-sm">{emp.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-white/50 text-sm font-mono">{emp.employee_id || '—'}</td>
                  <td className="px-6 py-4 text-white/50 text-sm">{emp.department || '—'}</td>
                  <td className="px-6 py-4 text-white/50 text-sm">{emp.pin || '—'}</td>
                  <td className="px-6 py-4">
                    {emp.is_active
                      ? <span className="status-in">Active</span>
                      : <span className="status-out">Deactivated</span>
                    }
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { setEditEmployee(emp); setShowModal(true) }}
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs text-white/60 hover:text-white transition-all"
                      >
                        Edit
                      </button>
                      {emp.is_active ? (
                        <button
                          onClick={() => setConfirmDeactivate(emp)}
                          className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg text-xs text-red-400 transition-all"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => handleReactivate(emp.id)}
                          className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg text-xs text-emerald-400 transition-all"
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      {showModal && (
        <EmployeeModal
          employee={editEmployee}
          onSave={() => { setShowModal(false); setEditEmployee(null); loadEmployees() }}
          onClose={() => { setShowModal(false); setEditEmployee(null) }}
        />
      )}

      {confirmDeactivate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-8 max-w-sm w-full mx-6 text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h3 className="text-xl font-bold text-white mb-2">Deactivate Employee?</h3>
            <p className="text-white/50 text-sm mb-6">
              <strong className="text-white">{confirmDeactivate.name}</strong> will no longer appear on the kiosk screen. Their attendance records will be preserved.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeactivate(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => handleDeactivate(confirmDeactivate)} className="btn-danger flex-1">Deactivate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
