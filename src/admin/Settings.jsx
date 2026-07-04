import { useState, useEffect } from 'react'
import PINEntry from '../components/PINEntry.jsx'
import { format, subDays } from 'date-fns'

export default function Settings() {
  const [companyName, setCompanyName] = useState('')
  const [newCompanyName, setNewCompanyName] = useState('')
  const [pinStep, setPinStep] = useState('idle') // idle | verify | new | confirm
  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [pinSuccess, setPinSuccess] = useState('')
  const [clearDate, setClearDate] = useState(format(subDays(new Date(), 365), 'yyyy-MM-dd'))
  const [clearConfirm, setClearConfirm] = useState(false)
  const [clearResult, setClearResult] = useState(null)
  const [factoryResetConfirm, setFactoryResetConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [companySaved, setCompanySaved] = useState(false)

  useEffect(() => {
    window.electronAPI.settings.get('company_name').then(name => {
      setCompanyName(name || '')
      setNewCompanyName(name || '')
    })
  }, [])

  const saveCompanyName = async () => {
    if (!newCompanyName.trim()) return
    setSaving(true)
    await window.electronAPI.settings.set('company_name', newCompanyName.trim())
    setCompanyName(newCompanyName.trim())
    setSaving(false)
    setCompanySaved(true)
    setTimeout(() => setCompanySaved(false), 2000)
  }

  // PIN change flow
  const handleOldPinSubmit = async (pin) => {
    const valid = await window.electronAPI.settings.verifyPIN(pin)
    if (valid) {
      setOldPin(pin)
      setPinStep('new')
      setPinError('')
    } else {
      setPinError('Incorrect current PIN.')
    }
  }

  const handleNewPinSubmit = (pin) => {
    setNewPin(pin)
    setPinStep('confirm')
    setPinError('')
  }

  const handleConfirmPinSubmit = async (pin) => {
    if (pin !== newPin) {
      setPinError('PINs do not match. Try again.')
      setPinStep('new')
      setNewPin('')
      return
    }
    await window.electronAPI.settings.setPIN(pin)
    setPinStep('idle')
    setPinError('')
    setPinSuccess('PIN changed successfully!')
    setTimeout(() => setPinSuccess(''), 3000)
  }

  const handleClearRecords = async () => {
    const result = await window.electronAPI.attendance.clearOld(clearDate)
    setClearResult(result)
    setClearConfirm(false)
  }

  const handleFactoryReset = async () => {
    await window.electronAPI.settings.factoryReset()
    window.location.reload()
  }

  return (
    <div className="flex-1 overflow-y-auto p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-white/40 text-sm mt-1">Configure your attendance system</p>
      </div>

      <div className="space-y-6 max-w-2xl">
        {/* Company Name */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-white mb-1">Company Name</h2>
          <p className="text-white/40 text-sm mb-4">Displayed on the kiosk screen header.</p>
          <div className="flex gap-3">
            <input
              type="text"
              className="input-field flex-1"
              value={newCompanyName}
              onChange={e => setNewCompanyName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveCompanyName()}
            />
            <button onClick={saveCompanyName} disabled={saving || newCompanyName === companyName} className="btn-primary whitespace-nowrap">
              {companySaved ? '✓ Saved!' : saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>

        {/* Change PIN */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-white mb-1">Admin PIN</h2>
          <p className="text-white/40 text-sm mb-4">Change the 4-digit PIN used to access this admin panel.</p>

          {pinStep === 'idle' && (
            <button onClick={() => { setPinStep('verify'); setPinError(''); setPinSuccess('') }} className="btn-ghost">
              Change PIN
            </button>
          )}

          {pinStep === 'verify' && (
            <div>
              <p className="text-white/60 text-sm mb-4">Enter your current PIN to verify:</p>
              <PINEntry onSubmit={handleOldPinSubmit} error={pinError} />
              <button onClick={() => setPinStep('idle')} className="mt-3 text-white/30 hover:text-white/60 text-sm">Cancel</button>
            </div>
          )}

          {pinStep === 'new' && (
            <div>
              <p className="text-white/60 text-sm mb-4">Enter your new 4-digit PIN:</p>
              <PINEntry onSubmit={handleNewPinSubmit} error={pinError} />
              <button onClick={() => setPinStep('idle')} className="mt-3 text-white/30 hover:text-white/60 text-sm">Cancel</button>
            </div>
          )}

          {pinStep === 'confirm' && (
            <div>
              <p className="text-white/60 text-sm mb-4">Confirm your new PIN:</p>
              <PINEntry onSubmit={handleConfirmPinSubmit} error={pinError} />
              <button onClick={() => setPinStep('idle')} className="mt-3 text-white/30 hover:text-white/60 text-sm">Cancel</button>
            </div>
          )}

          {pinSuccess && (
            <div className="mt-4 px-4 py-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-300 text-sm">
              {pinSuccess}
            </div>
          )}
        </div>

        {/* Clear Old Records */}
        <div className="glass-card p-6 border border-red-500/20">
          <h2 className="text-lg font-semibold text-white mb-1">Clear Old Records</h2>
          <p className="text-white/40 text-sm mb-4">
            Permanently delete attendance records before a specific date. Employee records are preserved.
            <strong className="text-amber-400"> This cannot be undone.</strong>
          </p>
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="label text-xs">Delete records before</label>
              <input type="date" className="input-field py-2 text-sm" value={clearDate} onChange={e => setClearDate(e.target.value)} />
            </div>
            <button onClick={() => setClearConfirm(true)} className="btn-danger whitespace-nowrap">
              Clear Records
            </button>
          </div>
          {clearResult && (
            <div className="mt-4 px-4 py-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-300 text-sm">
              ✓ Deleted {clearResult.deleted} record{clearResult.deleted !== 1 ? 's' : ''} successfully.
            </div>
          )}
        </div>

        {/* Factory Reset */}
        <div className="glass-card p-6 border border-red-500/50 bg-red-950/10">
          <h2 className="text-lg font-semibold text-red-400 mb-1">Factory Reset</h2>
          <p className="text-red-400/70 text-sm mb-4">
            Wipe all data including the company name, PIN, all employees, and all attendance logs.
            <strong className="text-red-400 font-bold"> The app will restart as if newly installed.</strong>
          </p>
          <button onClick={() => setFactoryResetConfirm(true)} className="btn-danger w-full py-3 text-sm font-bold">
            FACTORY RESET APP
          </button>
        </div>

        {/* App Info */}
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-white mb-4">About</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-white/40">App Version</span>
              <span className="text-white">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Database</span>
              <span className="text-white">SQLite (better-sqlite3)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Mode</span>
              <span className="text-white">Fully Offline</span>
            </div>
            
            <div className="pt-4 mt-2 border-t border-white/10 text-center">
              <p className="text-white/40 italic text-xs">
                Created with ❤️, ☕, and of course Claude by Ayush Patidar
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Confirmation Modal */}
      {clearConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="glass-card p-8 max-w-sm w-full mx-6 text-center">
            <div className="text-4xl mb-4">⚠️</div>
            <h3 className="text-xl font-bold text-white mb-2">Confirm Delete</h3>
            <p className="text-white/50 text-sm mb-6">
              All attendance records before <strong className="text-white">{clearDate}</strong> will be permanently deleted. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setClearConfirm(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={handleClearRecords} className="btn-danger flex-1">Delete Records</button>
            </div>
          </div>
        </div>
      )}

      {/* Factory Reset Confirmation Modal */}
      {factoryResetConfirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md">
          <div className="glass-card p-8 max-w-sm w-full mx-6 text-center border border-red-500/50">
            <div className="text-5xl mb-4">🚨</div>
            <h3 className="text-xl font-bold text-red-400 mb-2">FACTORY RESET</h3>
            <p className="text-white/70 text-sm mb-6">
              Are you absolutely sure? This will wipe EVERYTHING. You cannot recover this data.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setFactoryResetConfirm(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={handleFactoryReset} className="btn-danger flex-1 font-bold">WIPE DATA</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
