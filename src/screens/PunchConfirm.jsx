import { useState, useEffect } from 'react'
import { format } from 'date-fns'

export default function PunchConfirm({ employee, onPunchDone, onCancel }) {
  const [action, setAction] = useState(null) // 'in' | 'out' | 'loading'
  const [loading, setLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [openRecord, setOpenRecord] = useState(null)

  useEffect(() => {
    const checkStatus = async () => {
      setAction('loading')
      const records = await window.electronAPI.attendance.getToday()
      const empRecords = records.filter(r => r.employee_id === employee.id)
      const latest = empRecords.sort((a, b) => b.id - a.id)[0]
      if (!latest || latest.clock_out) {
        setAction('in')
        setOpenRecord(null)
      } else {
        setAction('out')
        setOpenRecord(latest)
      }
    }
    checkStatus()
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [employee.id])

  const elapsed = openRecord ? Math.max(0, currentTime - new Date(openRecord.clock_in)) : 0
  const elapsedHours = Math.floor(elapsed / 3600000)
  const elapsedMinutes = Math.floor((elapsed % 3600000) / 60000)
  const elapsedLabel = `${elapsedHours}h ${String(elapsedMinutes).padStart(2, '0')}m`

  const handlePunch = async () => {
    setLoading(true)
    let result
    try {
      if (action === 'in') {
        result = await window.electronAPI.attendance.clockIn(employee.id)
      } else {
        result = await window.electronAPI.attendance.clockOut(employee.id)
      }
      onPunchDone({ ...result, action, employee })
    } catch (err) {
      onPunchDone({ success: false, message: err.message, action, employee })
    }
  }

  const isIn = action === 'in'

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

  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-900 relative overflow-hidden animate-fade-in">
      <div className={`absolute inset-0 ${isIn ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950' : 'bg-gradient-to-br from-slate-900 via-slate-900 to-red-950'}`} />
      <div className={`absolute top-0 right-0 w-96 h-96 ${isIn ? 'bg-emerald-600/15' : 'bg-red-600/15'} rounded-full blur-3xl`} />
      <div className={`absolute bottom-0 left-0 w-64 h-64 ${isIn ? 'bg-emerald-600/10' : 'bg-red-600/10'} rounded-full blur-3xl`} />

      <button onClick={onCancel} className="absolute top-6 left-6 btn-ghost flex items-center gap-2 z-10">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Cancel
      </button>

      <div className="relative z-10 glass-card p-12 max-w-md w-full mx-6 text-center animate-bounce-in">
        <div className={`w-24 h-24 rounded-2xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-3xl font-bold text-white mx-auto mb-6 shadow-2xl`}>
          {getInitials(employee.name)}
        </div>

        <h2 className="text-3xl font-bold text-white mb-1">{employee.name}</h2>
        {employee.department && (
          <p className="text-white/50 text-sm mb-6">{employee.department}</p>
        )}

        <div className="glass-card px-6 py-4 mb-8 inline-block">
          <p className="text-white/40 text-xs font-medium uppercase tracking-wider mb-1">Current Time</p>
          <p className="text-white text-3xl font-bold tabular-nums">{format(currentTime, 'HH:mm:ss')}</p>
          <p className="text-white/40 text-sm mt-1">{format(currentTime, 'EEEE, MMMM d, yyyy')}</p>
        </div>

        {action === 'loading' ? (
          <div className="flex justify-center mb-6">
            <div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <p className={`text-sm font-medium mb-2 ${isIn ? 'text-emerald-400' : 'text-red-400'}`}>
              {isIn ? '● Ready to Clock In' : '● Currently Clocked In — Ready to Clock Out'}
            </p>

            {!isIn && openRecord && (
              <p className="text-white/50 text-sm mb-4">
                Clocked in at {format(new Date(openRecord.clock_in), 'h:mm a')} ·{' '}
                <span className="text-white font-semibold tabular-nums">{elapsedLabel}</span> elapsed
              </p>
            )}

            <button
              onClick={handlePunch}
              disabled={loading}
              className={`w-full py-5 rounded-2xl text-white text-2xl font-bold transition-all duration-200 active:scale-95 shadow-2xl ${
                isIn
                  ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 shadow-emerald-500/30'
                  : 'bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 shadow-red-500/30'
              } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </div>
              ) : (
                isIn ? '✓ CLOCK IN' : '⏹ CLOCK OUT'
              )}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
