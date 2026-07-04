import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'

export default function Dashboard() {
  const [todayData, setTodayData] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const [records, emps] = await Promise.all([
        window.electronAPI.attendance.getToday(),
        window.electronAPI.employees.getAll(false),
      ])
      setTodayData(records)
      setEmployees(emps)
      setLoading(false)
    }
    load()
  }, [])

  // Build status for each employee
  const statusMap = {}
  for (const rec of todayData) {
    if (!statusMap[rec.employee_id] || rec.id > statusMap[rec.employee_id].id) {
      statusMap[rec.employee_id] = rec
    }
  }

  const presentEmployees = employees.filter(e => statusMap[e.id]?.clock_in && !statusMap[e.id]?.clock_out)
  const absentEmployees = employees.filter(e => !statusMap[e.id])
  const clockedOutEmployees = employees.filter(e => statusMap[e.id]?.clock_out)
  const missingClockout = todayData.filter(r => r.clock_in && !r.clock_out)

  const formatTime = (iso) => {
    if (!iso) return '--'
    try { return format(parseISO(iso), 'h:mm a') } catch { return iso }
  }

  const statCards = [
    { label: 'Present', value: presentEmployees.length, color: 'emerald', icon: '✅' },
    { label: 'Clocked Out', value: clockedOutEmployees.length, color: 'blue', icon: '👋' },
    { label: 'Absent', value: absentEmployees.length, color: 'slate', icon: '❌' },
    { label: 'Missing Clock-out', value: missingClockout.length, color: 'amber', icon: '⚠️' },
  ]

  const colorMap = {
    emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    blue: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
    slate: 'bg-slate-500/10 border-slate-500/20 text-slate-400',
    amber: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
  }

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-white/40 text-sm mt-1">
          Today — {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {statCards.map(card => (
          <div key={card.label} className={`glass-card p-6 border ${colorMap[card.color]}`}>
            <div className="text-3xl mb-3">{card.icon}</div>
            <div className="text-3xl font-bold text-white">{loading ? '—' : card.value}</div>
            <div className="text-sm text-white/50 mt-1">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Currently In */}
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <h2 className="text-white font-semibold">Currently In ({presentEmployees.length})</h2>
          </div>
          <div className="divide-y divide-white/5 max-h-64 overflow-y-auto">
            {loading ? (
              <div className="p-6 text-white/30 text-center text-sm">Loading...</div>
            ) : presentEmployees.length === 0 ? (
              <div className="p-6 text-white/30 text-center text-sm">No one is currently clocked in</div>
            ) : (
              presentEmployees.map(emp => {
                const rec = statusMap[emp.id]
                return (
                  <div key={emp.id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-white text-sm font-medium">{emp.name}</p>
                      <p className="text-white/40 text-xs">{emp.department || 'No dept.'}</p>
                    </div>
                    <div className="text-right">
                      <span className="status-in">In since {formatTime(rec?.clock_in)}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Absent Today */}
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10">
            <h2 className="text-white font-semibold">Not Checked In ({absentEmployees.length})</h2>
          </div>
          <div className="divide-y divide-white/5 max-h-64 overflow-y-auto">
            {loading ? (
              <div className="p-6 text-white/30 text-center text-sm">Loading...</div>
            ) : absentEmployees.length === 0 ? (
              <div className="p-6 text-white/30 text-center text-sm">Everyone has checked in today!</div>
            ) : (
              absentEmployees.map(emp => (
                <div key={emp.id} className="px-6 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-white/70 text-sm font-medium">{emp.name}</p>
                    <p className="text-white/30 text-xs">{emp.department || 'No dept.'}</p>
                  </div>
                  <span className="status-out">Absent</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="glass-card overflow-hidden mt-6">
        <div className="px-6 py-4 border-b border-white/10">
          <h2 className="text-white font-semibold">Today's Punch Log</h2>
        </div>
        <div className="divide-y divide-white/5 max-h-80 overflow-y-auto">
          {loading ? (
            <div className="p-6 text-white/30 text-center text-sm">Loading...</div>
          ) : todayData.length === 0 ? (
            <div className="p-6 text-white/30 text-center text-sm">No attendance records for today</div>
          ) : (
            [...todayData].sort((a, b) => b.id - a.id).map(rec => (
              <div key={rec.id} className="px-6 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400">
                    {rec.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{rec.name}</p>
                    <p className="text-white/30 text-xs">{rec.department || ''}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-emerald-400">In: {formatTime(rec.clock_in)}</span>
                  {rec.clock_out
                    ? <span className="text-blue-400">Out: {formatTime(rec.clock_out)}</span>
                    : <span className="status-missing">No Clock-out</span>
                  }
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
