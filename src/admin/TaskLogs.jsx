import { useState, useEffect } from 'react'
import { format, parseISO, subDays } from 'date-fns'

export default function TaskLogs() {
  const [logs, setLogs] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [filters, setFilters] = useState({
    startDate: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    employeeId: '',
  })

  useEffect(() => {
    window.electronAPI.employees.getAll(true).then(setEmployees)
  }, [])

  const loadLogs = async () => {
    setLoading(true)
    const data = await window.electronAPI.taskLogs.getByRange(
      filters.startDate,
      filters.endDate,
      filters.employeeId ? parseInt(filters.employeeId) : null
    )
    setLogs(data)
    setLoading(false)
  }

  useEffect(() => { loadLogs() }, [])

  const handleExport = async () => {
    const exportData = logs.map(r => ({
      name: r.name,
      employee_id: r.emp_id_string,
      department: r.department,
      date: r.date,
      task_description: r.description,
      logged_at: r.created_at,
    }))
    await window.electronAPI.export.toCSV(exportData, `task_logs_${filters.startDate}_to_${filters.endDate}.csv`)
  }

  const handleDelete = async (id) => {
    await window.electronAPI.taskLogs.delete(id)
    setDeleteConfirm(null)
    loadLogs()
  }

  const avatarColors = [
    'from-violet-500 to-indigo-500',
    'from-indigo-500 to-cyan-500',
    'from-emerald-500 to-teal-500',
    'from-amber-500 to-orange-500',
    'from-pink-500 to-rose-500',
    'from-cyan-500 to-blue-500',
  ]

  const getInitials = (name) =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="flex-1 overflow-hidden flex flex-col p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Task Logs</h1>
          <p className="text-white/40 text-sm mt-1">{logs.length} entries found</p>
        </div>
        <button
          onClick={handleExport}
          className="btn-primary flex items-center gap-2"
          disabled={logs.length === 0}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-6 flex gap-4 items-end">
        <div className="flex-1">
          <label className="label text-xs">From Date</label>
          <input
            type="date"
            className="input-field py-2 text-sm"
            value={filters.startDate}
            onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))}
          />
        </div>
        <div className="flex-1">
          <label className="label text-xs">To Date</label>
          <input
            type="date"
            className="input-field py-2 text-sm"
            value={filters.endDate}
            onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))}
          />
        </div>
        <div className="flex-1">
          <label className="label text-xs">Employee</label>
          <select
            className="input-field py-2 text-sm"
            value={filters.employeeId}
            onChange={e => setFilters(f => ({ ...f, employeeId: e.target.value }))}
          >
            <option value="">All Employees</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
        <button onClick={loadLogs} className="btn-primary py-2 px-6 text-sm">Search</button>
      </div>

      {/* Log cards */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-white/30">
            <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25ZM6.75 12h.008v.008H6.75V12Zm0 3h.008v.008H6.75V15Zm0 3h.008v.008H6.75V18Z" />
            </svg>
            <p className="text-lg font-medium">No task logs found</p>
            <p className="text-sm mt-1">Employees can log their work when clocking out.</p>
          </div>
        ) : (
          logs.map(log => {
            const color = avatarColors[(log.employee_id || 0) % avatarColors.length]
            return (
              <div key={log.id} className="glass-card p-5 flex gap-4 items-start group hover:bg-white/[0.03] transition-colors">
                {/* Avatar */}
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center text-sm font-bold text-white flex-shrink-0 mt-0.5`}>
                  {getInitials(log.name)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1 flex-wrap">
                    <span className="text-white font-semibold">{log.name}</span>
                    {log.department && (
                      <span className="text-xs px-2 py-0.5 bg-white/10 rounded-full text-white/50">{log.department}</span>
                    )}
                    <span className="text-white/30 text-xs ml-auto">
                      {log.date} · {log.created_at ? format(parseISO(log.created_at.replace(' ', 'T')), 'h:mm a') : ''}
                    </span>
                  </div>
                  <p className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap">{log.description}</p>
                </div>

                {/* Delete */}
                <button
                  onClick={() => setDeleteConfirm(log)}
                  className="opacity-0 group-hover:opacity-100 flex-shrink-0 p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all"
                  title="Delete log"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                  </svg>
                </button>
              </div>
            )
          })
        )}
      </div>

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-8 max-w-sm w-full mx-6 text-center">
            <div className="text-4xl mb-4">🗑️</div>
            <h3 className="text-xl font-bold text-white mb-2">Delete Log?</h3>
            <p className="text-white/50 text-sm mb-6">
              This will permanently delete <strong className="text-white">{deleteConfirm.name}</strong>'s task log from{' '}
              <strong className="text-white">{deleteConfirm.date}</strong>.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm.id)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
