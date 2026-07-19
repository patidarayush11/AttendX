import { useState } from 'react'
import brandIcon from '../brand/icon.svg'

const STEPS = ['Company', 'Admin PIN', 'First Employees']

export default function SetupWizard({ onComplete }) {
  const [step, setStep] = useState(0)
  const [companyName, setCompanyName] = useState('')
  const [pin, setPin] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [employees, setEmployees] = useState([{ name: '', employee_id: '', department: '' }])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const validateStep = () => {
    setError('')
    if (step === 0) {
      if (!companyName.trim()) { setError('Company name is required.'); return false }
    }
    if (step === 1) {
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) { setError('PIN must be exactly 4 digits.'); return false }
      if (pin !== pinConfirm) { setError('PINs do not match.'); return false }
    }
    return true
  }

  const nextStep = () => {
    if (!validateStep()) return
    setStep(s => s + 1)
  }

  const handleFinish = async () => {
    if (!validateStep()) return
    setSaving(true)
    try {
      await window.electronAPI.settings.set('company_name', companyName.trim())
      await window.electronAPI.settings.setPIN(pin)

      // Add employees that have names
      for (const emp of employees) {
        if (emp.name.trim()) {
          await window.electronAPI.employees.add({
            name: emp.name.trim(),
            employee_id: emp.employee_id.trim() || null,
            department: emp.department.trim() || null,
          })
        }
      }
      onComplete()
    } catch (err) {
      setError('Setup failed: ' + err.message)
      setSaving(false)
    }
  }

  const updateEmployee = (index, field, value) => {
    setEmployees(prev => prev.map((e, i) => i === index ? { ...e, [field]: value } : e))
  }

  const addEmployeeRow = () => {
    setEmployees(prev => [...prev, { name: '', employee_id: '', department: '' }])
  }

  const removeEmployeeRow = (index) => {
    if (employees.length === 1) return
    setEmployees(prev => prev.filter((_, i) => i !== index))
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-900 relative overflow-hidden">
      {/* Animated aurora background */}
      <div className="aurora-blob absolute top-0 left-1/4 w-96 h-96 bg-brand/20 rounded-full blur-3xl" />
      <div className="aurora-blob-2 absolute bottom-0 right-1/4 w-96 h-96 bg-brand-blue/20 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-lg px-6 animate-slide-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl overflow-hidden mb-4 shadow-xl shadow-brand/30 ring-1 ring-white/10">
            <img src={brandIcon} alt="AttendDesk" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-4xl font-extrabold mb-2 tracking-tight">
            <span className="text-brand-gradient">Setup Attendance Manager</span>
          </h1>
          <p className="text-white/50">Let's get everything configured for your office.</p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                i < step ? 'bg-emerald-500 text-white' :
                i === step ? 'bg-brand text-white shadow-lg shadow-brand/40' :
                'bg-white/10 text-white/30'
              }`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className={`text-sm ${i === step ? 'text-white' : 'text-white/40'}`}>{s}</span>
              {i < STEPS.length - 1 && <div className={`w-8 h-px ${i < step ? 'bg-emerald-500' : 'bg-white/20'}`} />}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <div className="glass-card p-8">
          {step === 0 && (
            <div className="animate-fade-in">
              <h2 className="text-xl font-bold text-white mb-1">Company Information</h2>
              <p className="text-white/50 text-sm mb-6">This name will appear on the kiosk screen.</p>
              <label className="label">Company Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Acme Corp"
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && nextStep()}
                autoFocus
              />
            </div>
          )}

          {step === 1 && (
            <div className="animate-fade-in">
              <h2 className="text-xl font-bold text-white mb-1">Set Admin PIN</h2>
              <p className="text-white/50 text-sm mb-6">This 4-digit PIN protects the admin panel.</p>
              <div className="space-y-4">
                <div>
                  <label className="label">Admin PIN (4 digits)</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    className="input-field text-center text-2xl tracking-widest"
                    placeholder="••••"
                    value={pin}
                    onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="label">Confirm PIN</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    className="input-field text-center text-2xl tracking-widest"
                    placeholder="••••"
                    value={pinConfirm}
                    onChange={e => setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    onKeyDown={e => e.key === 'Enter' && nextStep()}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in">
              <h2 className="text-xl font-bold text-white mb-1">Add Your Employees</h2>
              <p className="text-white/50 text-sm mb-6">You can add more from the admin panel later.</p>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {employees.map((emp, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <div className="flex-1 grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        className="input-field text-sm py-2"
                        placeholder="Full Name *"
                        value={emp.name}
                        onChange={e => updateEmployee(i, 'name', e.target.value)}
                      />
                      <input
                        type="text"
                        className="input-field text-sm py-2"
                        placeholder="Employee ID"
                        value={emp.employee_id}
                        onChange={e => updateEmployee(i, 'employee_id', e.target.value)}
                      />
                      <input
                        type="text"
                        className="input-field text-sm py-2"
                        placeholder="Department"
                        value={emp.department}
                        onChange={e => updateEmployee(i, 'department', e.target.value)}
                      />
                    </div>
                    <button
                      onClick={() => removeEmployeeRow(i)}
                      className="p-2 text-white/30 hover:text-red-400 transition-colors mt-1"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={addEmployeeRow}
                className="mt-3 text-indigo-400 hover:text-indigo-300 text-sm flex items-center gap-1 transition-colors"
              >
                <span className="text-lg">+</span> Add another employee
              </button>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-4 px-4 py-3 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm">
              {error}
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8">
            <button
              onClick={() => step > 0 && setStep(s => s - 1)}
              className={`btn-ghost ${step === 0 ? 'opacity-0 pointer-events-none' : ''}`}
            >
              Back
            </button>
            {step < STEPS.length - 1 ? (
              <button onClick={nextStep} className="btn-primary">
                Continue →
              </button>
            ) : (
              <button onClick={handleFinish} disabled={saving} className="btn-success">
                {saving ? 'Setting up...' : '✓ Launch App'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
