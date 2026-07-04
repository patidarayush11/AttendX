import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'

export default function LeavesAdmin() {
  const [activeTab, setActiveTab] = useState('requests') // 'requests' | 'balances' | 'holidays'
  
  // Requests State
  const [requests, setRequests] = useState([])
  const [statusFilter, setStatusFilter] = useState('pending') // 'pending' | 'approved' | 'rejected' | 'all'
  
  // Balances State
  const [employees, setEmployees] = useState([])
  const [balances, setBalances] = useState({}) // empId -> balanceObj
  const [editingBalance, setEditingBalance] = useState(null)
  
  // Holidays State
  const [holidays, setHolidays] = useState([])
  const [newHolidayDate, setNewHolidayDate] = useState('')
  const [newHolidayName, setNewHolidayName] = useState('')
  const [holidayError, setHolidayError] = useState(null)

  const [loading, setLoading] = useState(false)

  const loadRequests = async () => {
    setLoading(true)
    const data = await window.electronAPI.leaves.getAllRequests(statusFilter === 'all' ? null : statusFilter)
    setRequests(data)
    setLoading(false)
  }

  const loadBalances = async () => {
    setLoading(true)
    const emps = await window.electronAPI.employees.getAll(false)
    setEmployees(emps)
    
    const bals = {}
    for (const emp of emps) {
      bals[emp.id] = await window.electronAPI.leaves.getBalance(emp.id)
    }
    setBalances(bals)
    setLoading(false)
  }

  const loadHolidays = async () => {
    setLoading(true)
    const hols = await window.electronAPI.holidays.getAll()
    setHolidays(hols)
    setLoading(false)
  }

  useEffect(() => {
    if (activeTab === 'requests') loadRequests()
    if (activeTab === 'balances') loadBalances()
    if (activeTab === 'holidays') loadHolidays()
  }, [activeTab, statusFilter])

  // Handlers
  const handleStatusUpdate = async (id, status) => {
    await window.electronAPI.leaves.updateRequestStatus(id, status)
    loadRequests()
  }

  const handleSaveBalance = async (empId) => {
    if (!editingBalance || editingBalance.id !== empId) return
    await window.electronAPI.leaves.setBalance(empId, parseInt(editingBalance.total))
    setEditingBalance(null)
    loadBalances()
  }

  const handleAddHoliday = async (e) => {
    e.preventDefault()
    setHolidayError(null)
    if (!newHolidayDate || !newHolidayName) return
    
    const res = await window.electronAPI.holidays.add(newHolidayDate, newHolidayName)
    if (!res.success) {
      setHolidayError(res.message)
      return
    }
    setNewHolidayDate('')
    setNewHolidayName('')
    loadHolidays()
  }

  const handleDeleteHoliday = async (id) => {
    await window.electronAPI.holidays.delete(id)
    loadHolidays()
  }

  return (
    <div className="flex-1 overflow-hidden flex flex-col p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Leaves & Holidays</h1>
          <p className="text-white/40 text-sm mt-1">Manage employee leaves and company holidays</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-white/10 pb-4">
        <button 
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === 'requests' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-white/50 hover:bg-white/5'}`}
        >
          Leave Requests
        </button>
        <button 
          onClick={() => setActiveTab('balances')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === 'balances' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-white/50 hover:bg-white/5'}`}
        >
          Leave Balances
        </button>
        <button 
          onClick={() => setActiveTab('holidays')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === 'holidays' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-white/50 hover:bg-white/5'}`}
        >
          Public Holidays
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        
        {/* REQUESTS TAB */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <div className="flex gap-2 mb-4">
              {['pending', 'approved', 'rejected', 'all'].map(status => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider border transition-all ${
                    statusFilter === status 
                      ? 'bg-white/20 text-white border-white/30' 
                      : 'bg-transparent text-white/40 border-transparent hover:bg-white/5'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" /></div>
            ) : requests.length === 0 ? (
              <p className="text-white/30 text-center p-8">No {statusFilter !== 'all' ? statusFilter : ''} requests found.</p>
            ) : (
              <div className="grid gap-4">
                {requests.map(req => {
                  const diffDays = Math.ceil(Math.abs(new Date(req.end_date) - new Date(req.start_date)) / (1000 * 60 * 60 * 24)) + 1
                  return (
                    <div key={req.id} className="glass-card p-5 flex flex-col md:flex-row gap-4 justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className="font-bold text-white text-lg">{req.name}</span>
                          <span className="text-white/40 text-xs px-2 py-0.5 bg-white/5 rounded-full">{req.department}</span>
                          {req.status === 'pending' && <span className="text-amber-400 text-xs px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded-full">Pending</span>}
                          {req.status === 'approved' && <span className="text-emerald-400 text-xs px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">Approved</span>}
                          {req.status === 'rejected' && <span className="text-red-400 text-xs px-2 py-0.5 bg-red-500/10 border border-red-500/20 rounded-full">Rejected</span>}
                        </div>
                        <div className="text-sm text-white/70 mb-2">
                          <span className="text-white font-medium">{format(parseISO(req.start_date), 'MMM d, yyyy')}</span>
                          {req.start_date !== req.end_date && <span> to <span className="text-white font-medium">{format(parseISO(req.end_date), 'MMM d, yyyy')}</span></span>}
                          <span className="text-white/40 ml-2">({diffDays} days)</span>
                        </div>
                        <p className="text-white/50 text-sm bg-white/5 p-3 rounded-lg border border-white/5">"{req.reason}"</p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {req.status !== 'approved' && (
                          <button 
                            onClick={() => handleStatusUpdate(req.id, 'approved')}
                            className="px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-xl text-sm font-medium transition-all"
                          >
                            Approve
                          </button>
                        )}
                        {req.status !== 'rejected' && (
                          <button 
                            onClick={() => handleStatusUpdate(req.id, 'rejected')}
                            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 rounded-xl text-sm font-medium transition-all"
                          >
                            Reject
                          </button>
                        )}
                        {req.status !== 'pending' && (
                          <button 
                            onClick={() => handleStatusUpdate(req.id, 'pending')}
                            className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/50 border border-white/10 rounded-xl text-sm font-medium transition-all"
                          >
                            Reset to Pending
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* BALANCES TAB */}
        {activeTab === 'balances' && (
          <div>
            <div className="glass-card overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="px-6 py-4 font-medium text-white/60">Employee</th>
                    <th className="px-6 py-4 font-medium text-white/60">Department</th>
                    <th className="px-6 py-4 font-medium text-white/60 text-center">Total Leaves</th>
                    <th className="px-6 py-4 font-medium text-white/60 text-center">Used Leaves</th>
                    <th className="px-6 py-4 font-medium text-white/60 text-center">Remaining</th>
                    <th className="px-6 py-4 font-medium text-white/60 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {employees.map(emp => {
                    const bal = balances[emp.id] || { total_leaves: 0, used_leaves: 0 }
                    const isEditing = editingBalance && editingBalance.id === emp.id
                    return (
                      <tr key={emp.id} className="hover:bg-white/[0.02]">
                        <td className="px-6 py-4 font-medium text-white">{emp.name}</td>
                        <td className="px-6 py-4 text-white/50">{emp.department || '-'}</td>
                        <td className="px-6 py-4 text-center">
                          {isEditing ? (
                            <input
                              type="number"
                              min="0"
                              value={editingBalance.total}
                              onChange={e => setEditingBalance({...editingBalance, total: e.target.value})}
                              className="w-20 bg-white/10 border border-white/20 rounded px-2 py-1 text-white text-center focus:outline-none focus:border-cyan-500"
                              autoFocus
                            />
                          ) : (
                            <span className="text-white">{bal.total_leaves}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center text-white/50">{bal.used_leaves}</td>
                        <td className="px-6 py-4 text-center font-bold text-cyan-400">
                          {Math.max(0, bal.total_leaves - bal.used_leaves)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => setEditingBalance(null)} className="text-white/40 hover:text-white text-xs">Cancel</button>
                              <button onClick={() => handleSaveBalance(emp.id)} className="px-3 py-1 bg-cyan-500/20 text-cyan-300 rounded hover:bg-cyan-500/30 text-xs font-medium">Save</button>
                            </div>
                          ) : (
                            <button onClick={() => setEditingBalance({ id: emp.id, total: bal.total_leaves })} className="text-cyan-400 hover:text-cyan-300 text-sm font-medium">
                              Edit Total
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HOLIDAYS TAB */}
        {activeTab === 'holidays' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <form onSubmit={handleAddHoliday} className="glass-card p-6 sticky top-0">
                <h3 className="text-white font-semibold mb-4">Add Public Holiday</h3>
                {holidayError && <p className="text-red-400 text-xs mb-3 p-2 bg-red-500/10 rounded">{holidayError}</p>}
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-white/50 text-xs mb-1">Date</label>
                    <input 
                      type="date" 
                      required
                      value={newHolidayDate}
                      onChange={e => setNewHolidayDate(e.target.value)}
                      className="input-field text-sm py-2 w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 text-xs mb-1">Holiday Name</label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Christmas, New Year"
                      value={newHolidayName}
                      onChange={e => setNewHolidayName(e.target.value)}
                      className="input-field text-sm py-2 w-full"
                    />
                  </div>
                  <button type="submit" className="w-full btn-primary py-2 text-sm">Add Holiday</button>
                </div>
              </form>
            </div>
            
            <div className="md:col-span-2">
              <div className="grid gap-3">
                {holidays.length === 0 ? (
                  <p className="text-white/30 text-center p-8 glass-card">No public holidays added.</p>
                ) : (
                  holidays.map(h => (
                    <div key={h.id} className="glass-card p-4 flex items-center justify-between hover:bg-white/[0.03] transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="bg-white/10 rounded-lg px-3 py-2 text-center min-w-[60px]">
                          <p className="text-white/50 text-xs uppercase font-bold">{format(parseISO(h.date), 'MMM')}</p>
                          <p className="text-white font-bold text-xl leading-none mt-1">{format(parseISO(h.date), 'dd')}</p>
                        </div>
                        <div>
                          <p className="text-white font-semibold">{h.name}</p>
                          <p className="text-white/40 text-sm">{format(parseISO(h.date), 'EEEE, yyyy')}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteHoliday(h.id)}
                        className="p-2 text-white/30 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                        title="Delete holiday"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" /></svg>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
