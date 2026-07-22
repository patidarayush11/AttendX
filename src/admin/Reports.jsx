import { useState, useEffect } from 'react'
import { format } from 'date-fns'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export default function Reports() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [summary, setSummary] = useState([])
  const [loading, setLoading] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)

  const loadSummary = async () => {
    setLoading(true)
    const data = await window.electronAPI.attendance.getMonthlySummary(year, month)
    setSummary(data)
    setLoading(false)
  }

  useEffect(() => { loadSummary() }, [year, month])

  const handleExport = async () => {
    setExportLoading(true)
    const exportData = summary.map(row => ({
      name: row.name,
      employee_id: row.employee_id,
      department: row.department,
      month: `${MONTHS[month - 1]} ${year}`,
      days_present: row.days_present,
      wfh_days: row.wfh_days || 0,
      office_days: (row.days_present || 0) - (row.wfh_days || 0),
      leave_days: row.leave_days || 0,
      total_hours: row.total_hours,
    }))
    const filename = `monthly_report_${year}_${String(month).padStart(2, '0')}.csv`
    await window.electronAPI.export.toCSV(exportData, filename)
    setExportLoading(false)
  }

  const totalPresent = summary.reduce((sum, r) => sum + (r.days_present || 0), 0)
  const totalHours = summary.reduce((sum, r) => sum + (r.total_hours || 0), 0)
  const totalWfh = summary.reduce((sum, r) => sum + (r.wfh_days || 0), 0)
  const totalLeave = summary.reduce((sum, r) => sum + (r.leave_days || 0), 0)

  const years = []
  for (let y = now.getFullYear(); y >= now.getFullYear() - 5; y--) years.push(y)

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Monthly Reports</h1>
          <p className="text-white/40 text-sm mt-1">Summary of attendance for the selected month</p>
        </div>
        <button onClick={handleExport} disabled={exportLoading || summary.length === 0} className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          {exportLoading ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      {/* Month / Year picker */}
      <div className="flex items-center gap-4 mb-8">
        <div className="glass-card px-4 py-3 flex items-center gap-3">
          <svg className="w-4 h-4 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5" />
          </svg>
          <select className="bg-transparent text-white text-sm focus:outline-none" value={month} onChange={e => setMonth(parseInt(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1} className="bg-slate-800">{m}</option>)}
          </select>
          <select className="bg-transparent text-white text-sm focus:outline-none" value={year} onChange={e => setYear(parseInt(e.target.value))}>
            {years.map(y => <option key={y} value={y} className="bg-slate-800">{y}</option>)}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-5 gap-4 mb-8">
        <div className="glass-card p-6">
          <p className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-2">Total Employees</p>
          <p className="text-3xl font-bold text-white">{summary.length}</p>
        </div>
        <div className="glass-card p-6">
          <p className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-2">Total Present Days</p>
          <p className="text-3xl font-bold text-emerald-400">{totalPresent}</p>
        </div>
        <div className="glass-card p-6">
          <p className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-2">Work From Home</p>
          <p className="text-3xl font-bold text-purple-400">{totalWfh}<span className="text-lg text-white/30 font-medium"> days</span></p>
        </div>
        <div className="glass-card p-6">
          <p className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-2">On Leave</p>
          <p className="text-3xl font-bold text-amber-400">{totalLeave}<span className="text-lg text-white/30 font-medium"> days</span></p>
        </div>
        <div className="glass-card p-6">
          <p className="text-white/40 text-xs font-semibold uppercase tracking-wider mb-2">Total Hours Worked</p>
          <p className="text-3xl font-bold text-indigo-400">{Math.round(totalHours * 10) / 10}h</p>
        </div>
      </div>

      {/* Summary Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-white font-semibold">Employee Summary — {MONTHS[month - 1]} {year}</h2>
          <span className="text-white/30 text-sm">{summary.length} employees</span>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10">
              <th className="px-6 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Employee</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-white/40 uppercase tracking-wider">Department</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-white/40 uppercase tracking-wider">Days Present</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-white/40 uppercase tracking-wider">WFH Days</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-white/40 uppercase tracking-wider">Leave Days</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-white/40 uppercase tracking-wider">Total Hours</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-white/40 uppercase tracking-wider">Avg Hours/Day</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={7} className="text-center py-10 text-white/30 text-sm">Loading...</td></tr>
            ) : summary.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-white/30 text-sm">No data for this month</td></tr>
            ) : (
              summary.map(row => {
                const avgHours = row.days_present > 0 ? Math.round((row.total_hours / row.days_present) * 10) / 10 : 0
                return (
                  <tr key={row.id} className="hover:bg-white/3 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-white font-medium text-sm">{row.name}</p>
                      <p className="text-white/30 text-xs font-mono">{row.employee_id || ''}</p>
                    </td>
                    <td className="px-6 py-4 text-white/50 text-sm">{row.department || '—'}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`text-lg font-bold ${row.days_present > 0 ? 'text-emerald-400' : 'text-white/20'}`}>
                        {row.days_present}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {row.wfh_days > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-purple-500/20 border border-purple-500/30 text-purple-300 text-sm font-bold">{row.wfh_days}</span>
                      ) : (
                        <span className="text-white/20 text-lg">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {row.leave_days > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/30 text-amber-300 text-sm font-bold">{row.leave_days}</span>
                      ) : (
                        <span className="text-white/20 text-lg">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`text-lg font-bold ${row.total_hours > 0 ? 'text-indigo-400' : 'text-white/20'}`}>
                        {row.total_hours}h
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-white/50 text-sm">{avgHours > 0 ? `${avgHours}h` : '—'}</span>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
