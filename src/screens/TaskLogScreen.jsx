import { useState, useEffect, useCallback } from 'react'
import { format, parseISO, subDays, isAfter, startOfDay } from 'date-fns'

function todayStr() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function TaskLogScreen({ employee, onDone }) {
  const [selectedDate, setSelectedDate] = useState(todayStr())
  const [logs, setLogs] = useState([])
  const [newEntry, setNewEntry] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [loadingLogs, setLoadingLogs] = useState(false)

  const getInitials = (name) =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  const avatarColors = [
    'from-violet-500 to-indigo-500',
    'from-indigo-500 to-cyan-500',
    'from-emerald-500 to-teal-500',
    'from-amber-500 to-orange-500',
    'from-pink-500 to-rose-500',
    'from-cyan-500 to-blue-500',
  ]
  const avatarColor = avatarColors[employee.id % avatarColors.length]

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true)
    const data = await window.electronAPI.taskLogs.getForDate(employee.id, selectedDate)
    setLogs(data)
    setLoadingLogs(false)
  }, [employee.id, selectedDate])

  useEffect(() => { loadLogs() }, [loadLogs])

  const handleDateChange = (e) => {
    const val = e.target.value
    // Block future dates
    if (val > todayStr()) return
    setSelectedDate(val)
  }

  const handleAdd = async () => {
    if (!newEntry.trim()) return
    setSaving(true)
    await window.electronAPI.taskLogs.add(employee.id, newEntry.trim(), selectedDate)
    setNewEntry('')
    await loadLogs()
    setSaving(false)
  }

  const handleDelete = async (id) => {
    await window.electronAPI.taskLogs.delete(id)
    setDeleteConfirm(null)
    loadLogs()
  }

  const isToday = selectedDate === todayStr()

  return (
    <div className="w-full h-full flex flex-col bg-slate-900 relative overflow-hidden animate-fade-in">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-violet-600/8 rounded-full blur-3xl" />

      {/* Back button */}
      <button
        onClick={onDone}
        className="absolute top-6 left-6 btn-ghost flex items-center gap-2 z-10"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Back
      </button>

      {/* Content */}
      <div className="relative z-10 flex flex-col h-full px-8 pt-16 pb-8 max-w-2xl mx-auto w-full">

        {/* Employee header */}
        <div className="flex items-center gap-4 mb-6">
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-xl font-bold text-white shadow-xl`}>
            {getInitials(employee.name)}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">{employee.name}</h2>
            {employee.department && (
              <p className="text-white/50 text-sm">{employee.department}</p>
            )}
          </div>
          <div className="ml-auto text-right">
            <p className="text-white/30 text-xs uppercase tracking-wider mb-1">Work Log</p>
            <p className="text-indigo-400 font-semibold text-sm">📝 Daily Journal</p>
          </div>
        </div>

        {/* Date picker */}
        <div className="glass-card p-4 mb-5 flex items-center gap-4">
          <svg className="w-5 h-5 text-white/40 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
          </svg>
          <div className="flex-1">
            <p className="text-white/40 text-xs mb-0.5">Logging for date</p>
            <input
              type="date"
              value={selectedDate}
              max={todayStr()}
              onChange={handleDateChange}
              className="bg-transparent text-white font-semibold text-sm focus:outline-none cursor-pointer"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const prev = format(subDays(new Date(selectedDate + 'T00:00:00'), 1), 'yyyy-MM-dd')
                setSelectedDate(prev)
              }}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white/70 transition-all"
              title="Previous day"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.75 19.5 8.25 12l7.5-7.5" />
              </svg>
            </button>
            <button
              onClick={() => {
                const next = format(new Date(new Date(selectedDate + 'T00:00:00').getTime() + 86400000), 'yyyy-MM-dd')
                if (next <= todayStr()) setSelectedDate(next)
              }}
              disabled={selectedDate >= todayStr()}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white/70 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              title="Next day"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m8.25 4.5 7.5 7.5-7.5 7.5" />
              </svg>
            </button>
            {!isToday && (
              <button
                onClick={() => setSelectedDate(todayStr())}
                className="px-3 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-400 text-xs font-medium transition-all"
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* Existing logs */}
        <div className="flex-1 overflow-y-auto mb-4 space-y-2 min-h-0">
          {loadingLogs ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-3 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-white/25">
              <svg className="w-10 h-10 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              <p className="text-sm">No entries for {isToday ? 'today' : selectedDate}</p>
              <p className="text-xs mt-1">Add your first entry below</p>
            </div>
          ) : (
            logs.map((log, idx) => (
              <div
                key={log.id}
                className="glass-card p-4 flex items-start gap-3 group hover:bg-white/[0.03] transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-indigo-400 text-xs font-bold">{idx + 1}</span>
                </div>
                <div className="flex-1">
                  <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">{log.description}</p>
                  <p className="text-white/25 text-xs mt-1">
                    {log.created_at ? format(parseISO(log.created_at.replace(' ', 'T')), 'h:mm a') : ''}
                  </p>
                </div>
                <button
                  onClick={() => setDeleteConfirm(log)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-white/25 hover:text-red-400 hover:bg-red-500/10 transition-all flex-shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        {/* New entry input */}
        <div className="glass-card p-4">
          <textarea
            className="w-full bg-transparent text-white text-sm placeholder-white/25 focus:outline-none resize-none leading-relaxed"
            rows={3}
            placeholder={`What did you work on ${isToday ? 'today' : 'on ' + selectedDate}?`}
            value={newEntry}
            onChange={e => setNewEntry(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleAdd()
            }}
          />
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
            <p className="text-white/20 text-xs">Ctrl + Enter to save</p>
            <div className="flex gap-2">
              <button onClick={onDone} className="btn-ghost text-sm px-4 py-2">Done</button>
              <button
                onClick={handleAdd}
                disabled={saving || !newEntry.trim()}
                className="btn-primary text-sm px-5 py-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : '+ Add Entry'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-8 max-w-sm w-full mx-6 text-center">
            <div className="text-4xl mb-4">🗑️</div>
            <h3 className="text-xl font-bold text-white mb-2">Delete Entry?</h3>
            <p className="text-white/50 text-sm mb-6">This will permanently remove this log entry.</p>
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
