import { useState, useEffect, useCallback } from 'react'
import { format, parseISO } from 'date-fns'

export default function LeaveScreen({ employee, onDone }) {
  const [balance, setBalance] = useState({ total_leaves: 0, used_leaves: 0 })
  const [requests, setRequests] = useState([])
  const [holidays, setHolidays] = useState([])
  const [loading, setLoading] = useState(true)

  // Form state
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    const [bal, reqs, hols] = await Promise.all([
      window.electronAPI.leaves.getBalance(employee.id),
      window.electronAPI.leaves.getEmployeeRequests(employee.id),
      window.electronAPI.holidays.getAll(),
    ])
    setBalance(bal)
    setRequests(reqs)
    
    // Filter future holidays
    const today = new Date().toISOString().split('T')[0]
    setHolidays(hols.filter(h => h.date >= today))
    
    setLoading(false)
  }, [employee.id])

  useEffect(() => { loadData() }, [loadData])

  const handleApply = async (e) => {
    e.preventDefault()
    if (!startDate || !endDate || !reason.trim()) {
      setError('Please fill all fields.')
      return
    }
    if (startDate > endDate) {
      setError('End date cannot be before start date.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await window.electronAPI.leaves.apply(employee.id, startDate, endDate, reason.trim())
      setStartDate('')
      setEndDate('')
      setReason('')
      await loadData()
    } catch (err) {
      setError('Failed to apply for leave.')
    } finally {
      setSubmitting(false)
    }
  }

  const getInitials = (name) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  const avatarColors = [
    'from-violet-500 to-indigo-500',
    'from-indigo-500 to-cyan-500',
    'from-emerald-500 to-teal-500',
    'from-amber-500 to-orange-500',
    'from-pink-500 to-rose-500',
    'from-cyan-500 to-blue-500',
  ]
  const avatarColor = avatarColors[employee.id % avatarColors.length]
  const remaining = Math.max(0, balance.total_leaves - balance.used_leaves)

  return (
    <div className="w-full h-full flex flex-col bg-slate-900 relative overflow-hidden animate-fade-in">
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-emerald-600/10 rounded-full blur-3xl" />

      <button onClick={onDone} className="absolute top-6 left-6 btn-ghost flex items-center gap-2 z-50 pointer-events-auto">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Back
      </button>

      <div className="relative z-10 flex-1 overflow-y-auto px-8 pt-20 pb-8">
        <div className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Info & Form */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Employee Card */}
            <div className="glass-card p-6 flex flex-col items-center text-center">
              <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-2xl font-bold text-white shadow-xl mb-4`}>
                {getInitials(employee.name)}
              </div>
              <h2 className="text-xl font-bold text-white">{employee.name}</h2>
              {employee.department && <p className="text-white/50 text-sm">{employee.department}</p>}
            </div>

            {/* Balance Card */}
            <div className="glass-card p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-full blur-xl -mr-10 -mt-10" />
              <h3 className="text-white/50 text-xs font-semibold uppercase tracking-wider mb-4">Leave Balance</h3>
              
              <div className="flex items-end gap-3 mb-4">
                <span className="text-5xl font-bold text-white tabular-nums">{remaining}</span>
                <span className="text-white/50 text-sm mb-1.5">remaining</span>
              </div>
              
              <div className="w-full bg-white/5 rounded-full h-2 mb-3 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-cyan-400 to-emerald-400 h-full rounded-full transition-all duration-1000"
                  style={{ width: `${balance.total_leaves > 0 ? (balance.used_leaves / balance.total_leaves) * 100 : 0}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-white/40 font-medium">
                <span>{balance.used_leaves} Used</span>
                <span>{balance.total_leaves} Total</span>
              </div>
            </div>

            {/* Apply Leave Form */}
            <form onSubmit={handleApply} className="glass-card p-6">
              <h3 className="text-white/80 text-sm font-semibold mb-4">Apply for Leave</h3>
              
              {error && (
                <div className="p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-white/50 text-xs mb-1">Start Date</label>
                    <input 
                      type="date" 
                      required
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="input-field text-sm py-2 w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 text-xs mb-1">End Date</label>
                    <input 
                      type="date"
                      required
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      min={startDate || new Date().toISOString().split('T')[0]}
                      className="input-field text-sm py-2 w-full"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-white/50 text-xs mb-1">Reason</label>
                  <textarea 
                    required
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    rows={2}
                    className="input-field text-sm py-2 w-full resize-none"
                    placeholder="e.g. Vacation, Sick leave..."
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="w-full btn-primary py-2.5 text-sm"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: History & Holidays */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Upcoming Holidays */}
            <div className="glass-card p-6">
              <h3 className="text-white/80 text-sm font-semibold mb-4 flex items-center gap-2">
                <span>🗓️</span> Upcoming Public Holidays
              </h3>
              {loading ? (
                <div className="h-20 flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
                </div>
              ) : holidays.length === 0 ? (
                <p className="text-white/30 text-sm py-4">No upcoming holidays scheduled.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {holidays.map(h => (
                    <div key={h.id} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
                      <div className="bg-white/10 rounded-lg p-2 text-center min-w-[50px]">
                        <p className="text-white/50 text-[10px] uppercase font-bold">{format(parseISO(h.date), 'MMM')}</p>
                        <p className="text-white font-bold text-lg leading-none mt-0.5">{format(parseISO(h.date), 'dd')}</p>
                      </div>
                      <div>
                        <p className="text-white text-sm font-medium">{h.name}</p>
                        <p className="text-white/40 text-xs">{format(parseISO(h.date), 'EEEE')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Leave History */}
            <div className="glass-card p-6 flex-1">
              <h3 className="text-white/80 text-sm font-semibold mb-4">Leave Request History</h3>
              {loading ? (
                <div className="h-32 flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
                </div>
              ) : requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-white/20">
                  <span className="text-4xl mb-3">📭</span>
                  <p className="text-sm">No leave requests found.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {requests.map(req => {
                    const diffDays = Math.ceil(Math.abs(new Date(req.end_date) - new Date(req.start_date)) / (1000 * 60 * 60 * 24)) + 1
                    return (
                      <div key={req.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-white text-sm font-semibold">
                              {format(parseISO(req.start_date), 'MMM d, yyyy')}
                              {req.start_date !== req.end_date && ` - ${format(parseISO(req.end_date), 'MMM d, yyyy')}`}
                            </span>
                            <span className="text-white/30 text-xs">· {diffDays} day{diffDays > 1 ? 's' : ''}</span>
                          </div>
                          <p className="text-white/60 text-sm mb-2">{req.reason}</p>
                          <p className="text-white/20 text-[10px]">Applied on {format(parseISO(req.created_at.replace(' ', 'T')), 'MMM d, h:mm a')}</p>
                        </div>
                        <div>
                          {req.status === 'pending' && <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-medium border border-amber-500/20">Pending</span>}
                          {req.status === 'approved' && <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-medium border border-emerald-500/20">Approved</span>}
                          {req.status === 'rejected' && <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-xs font-medium border border-red-500/20">Rejected</span>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
