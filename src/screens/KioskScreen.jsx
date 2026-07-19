import { useState, useEffect, useCallback } from 'react'
import LiveClock from '../components/LiveClock.jsx'
import EmployeeCard from '../components/EmployeeCard.jsx'

export default function KioskScreen({ onEmployeeSelect, onLogWork, onLeaves, onAdminOpen }) {
  const [employees, setEmployees] = useState([])
  const [todayRecords, setTodayRecords] = useState([])
  const [companyName, setCompanyName] = useState('AttendDesk')
  const [logo, setLogo] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  
  // Modals
  const [actionPicker, setActionPicker] = useState(null) // holds employee object
  const [pinPrompt, setPinPrompt] = useState(null) // holds employee object for PIN entry
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState(null)
  const [pinLoading, setPinLoading] = useState(false)

  const loadData = useCallback(async () => {
    const [emps, records, company, companyLogo] = await Promise.all([
      window.electronAPI.employees.getAll(false),
      window.electronAPI.attendance.getToday(),
      window.electronAPI.settings.get('company_name'),
      window.electronAPI.settings.get('company_logo'),
    ])
    setEmployees(emps)
    setTodayRecords(records)
    if (company) setCompanyName(company)
    setLogo(companyLogo || '')
    setLoading(false)
  }, [])

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [loadData])

  const statusMap = {}
  for (const rec of todayRecords) {
    if (!statusMap[rec.employee_id] || rec.id > statusMap[rec.employee_id].id) {
      statusMap[rec.employee_id] = rec
    }
  }

  const handleEmployeeClick = (employee) => {
    // Check if employee has a PIN set
    if (employee.pin) {
      setPinPrompt(employee)
      setPinInput('')
      setPinError(null)
    } else {
      setActionPicker(employee)
    }
  }

  const handlePinSubmit = async (e) => {
    e.preventDefault()
    if (!pinInput.trim()) return
    
    setPinLoading(true)
    setPinError(null)
    
    const res = await window.electronAPI.employees.verifyPin(pinPrompt.id, pinInput)
    setPinLoading(false)
    
    if (res.success) {
      const emp = pinPrompt
      setPinPrompt(null)
      setActionPicker(emp)
    } else {
      setPinError('Incorrect PIN')
      setPinInput('')
    }
  }

  const getEmployeeStatus = (empId) => {
    const rec = statusMap[empId]
    if (!rec) return 'out'
    if (rec.clock_in && !rec.clock_out) return 'in'
    return 'out'
  }

  const filteredEmployees = employees.filter(emp =>
    emp.name.toLowerCase().includes(search.toLowerCase()) ||
    (emp.department || '').toLowerCase().includes(search.toLowerCase())
  )

  const presentCount = employees.filter(e => getEmployeeStatus(e.id) === 'in').length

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

  return (
    <div className="w-full h-full flex flex-col bg-slate-900 relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-600/10 rounded-full blur-3xl" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-8 pt-6 pb-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center overflow-hidden">
            {logo ? (
              <img src={logo} alt={companyName} className="w-full h-full object-contain" />
            ) : (
              <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{companyName}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-emerald-400 text-sm font-medium">{presentCount} Present</span>
              <span className="text-white/30 text-sm">·</span>
              <span className="text-white/40 text-sm">{employees.length - presentCount} Out</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <LiveClock />
          <button
            onClick={onAdminOpen}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white/40 hover:text-white/70 text-sm transition-all duration-200 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
            </svg>
            Admin
          </button>
        </div>
      </header>

      {/* Search bar */}
      <div className="relative z-10 px-8 pb-4">
        <div className="relative max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <input
            type="text"
            className="w-full pl-9 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/30 transition-all"
            placeholder="Search by name or department..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Prompt text */}
      <div className="relative z-10 px-8 mb-4">
        <p className="text-white/40 text-sm">
          {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''} · Tap your name to clock in/out or log work
        </p>
      </div>

      {/* Employee Grid */}
      <div className="relative z-10 flex-1 overflow-y-auto px-8 pb-4">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-white/30">
            <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z" />
            </svg>
            <p className="text-lg font-medium">No employees found</p>
            <p className="text-sm mt-1">
              {employees.length === 0 ? 'Add employees from the Admin panel.' : 'Try a different search term.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {filteredEmployees.map(emp => (
              <EmployeeCard
                key={emp.id}
                employee={emp}
                status={getEmployeeStatus(emp.id)}
                onClick={() => handleEmployeeClick(emp)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Credit Footer */}
      <div className="relative z-10 w-full py-3 text-center">
        <p className="text-white/20 text-xs tracking-wide">
          Created with ❤️, ☕, and of course Claude by Ayush Patidar
        </p>
      </div>

      {/* Action Picker Modal */}
      {actionPicker && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setActionPicker(null)}
        >
          <div
            className="glass-card p-6 max-w-xs w-full mx-6 animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            {/* Employee info */}
            <div className="flex items-center gap-3 mb-5">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${avatarColors[actionPicker.id % avatarColors.length]} flex items-center justify-center text-lg font-bold text-white`}>
                {getInitials(actionPicker.name)}
              </div>
              <div>
                <p className="text-white font-semibold">{actionPicker.name}</p>
                {actionPicker.department && (
                  <p className="text-white/40 text-xs">{actionPicker.department}</p>
                )}
              </div>
            </div>

            <p className="text-white/40 text-xs uppercase tracking-wider mb-3">What would you like to do?</p>

            {/* Clock In/Out */}
            <button
              onClick={() => { setActionPicker(null); onEmployeeSelect(actionPicker) }}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl mb-2 transition-all text-left font-medium ${
                getEmployeeStatus(actionPicker.id) === 'in'
                  ? 'bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300'
                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300'
              }`}
            >
              <span className="text-xl">
                {getEmployeeStatus(actionPicker.id) === 'in' ? '⏹' : '✓'}
              </span>
              <div>
                <p className="text-sm font-semibold">
                  {getEmployeeStatus(actionPicker.id) === 'in' ? 'Clock Out' : 'Clock In'}
                </p>
                <p className="text-xs opacity-60">
                  {getEmployeeStatus(actionPicker.id) === 'in' ? 'Record your departure time' : 'Record your arrival time'}
                </p>
              </div>
            </button>

            {/* Log Work */}
            <button
              onClick={() => { setActionPicker(null); onLogWork(actionPicker) }}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl mb-2 transition-all text-left font-medium bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300"
            >
              <span className="text-xl">📝</span>
              <div>
                <p className="text-sm font-semibold">Log Work</p>
                <p className="text-xs opacity-60">Add or view daily task entries</p>
              </div>
            </button>

            {/* Leaves & Holidays */}
            <button
              onClick={() => { setActionPicker(null); onLeaves(actionPicker) }}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl mb-4 transition-all text-left font-medium bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300"
            >
              <span className="text-xl">🏝️</span>
              <div>
                <p className="text-sm font-semibold">Leaves & Holidays</p>
                <p className="text-xs opacity-60">View balance and apply</p>
              </div>
            </button>

            <button
              onClick={() => setActionPicker(null)}
              className="w-full py-2 text-white/30 hover:text-white/60 text-sm transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* PIN Auth Modal */}
      {pinPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setPinPrompt(null)} />
          <div className="glass-card relative z-10 w-full max-w-sm p-6 flex flex-col animate-scale-in">
            
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 mx-auto flex items-center justify-center text-white text-2xl mb-3 shadow-xl">
                🔒
              </div>
              <h2 className="text-xl font-bold text-white">Enter PIN</h2>
              <p className="text-white/50 text-sm mt-1">Authenticate as {pinPrompt.name}</p>
            </div>

            <form onSubmit={handlePinSubmit}>
              <div className="mb-4">
                <input
                  type="password"
                  autoFocus
                  maxLength={10}
                  value={pinInput}
                  onChange={e => setPinInput(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-center text-2xl tracking-widest text-white focus:outline-none focus:border-cyan-500 transition-colors"
                  placeholder="••••"
                  disabled={pinLoading}
                />
              </div>
              
              {pinError && (
                <p className="text-red-400 text-sm text-center mb-4">{pinError}</p>
              )}

              <button
                type="submit"
                disabled={pinLoading || !pinInput}
                className="w-full btn-primary py-3 mb-2"
              >
                {pinLoading ? 'Verifying...' : 'Unlock'}
              </button>
              
              <button
                type="button"
                onClick={() => setPinPrompt(null)}
                className="w-full py-2 text-white/30 hover:text-white/60 text-sm transition-colors"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
