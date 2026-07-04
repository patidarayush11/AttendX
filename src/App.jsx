import { useState, useEffect } from 'react'
import SetupWizard from './screens/SetupWizard.jsx'
import KioskScreen from './screens/KioskScreen.jsx'
import PunchConfirm from './screens/PunchConfirm.jsx'
import PunchSuccess from './screens/PunchSuccess.jsx'
import TaskLogScreen from './screens/TaskLogScreen.jsx'
import LeaveScreen from './screens/LeaveScreen.jsx'
import AdminPanel from './screens/AdminPanel.jsx'

// Screen state machine:
// 'loading' → 'setup' | 'kiosk' → 'confirm' → 'success' → 'kiosk'
//                              → 'tasklog' → 'kiosk'
//                              → 'leaves' → 'kiosk'
// 'admin' overlay can be activated from 'kiosk' via F12 or button

export default function App() {
  const [screen, setScreen] = useState('loading')
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [punchResult, setPunchResult] = useState(null)
  const [showAdmin, setShowAdmin] = useState(false)

  useEffect(() => {
    window.electronAPI.settings.isSetupComplete().then(complete => {
      setScreen(complete ? 'kiosk' : 'setup')
    })

    const cleanup = window.electronAPI.onAdminOpen(() => {
      setShowAdmin(true)
    })

    return cleanup
  }, [])

  const handleEmployeeSelect = (employee) => {
    setSelectedEmployee(employee)
    setScreen('confirm')
  }

  const handleLogWork = (employee) => {
    setSelectedEmployee(employee)
    setScreen('tasklog')
  }

  const handleLeaves = (employee) => {
    setSelectedEmployee(employee)
    setScreen('leaves')
  }

  const handlePunchDone = (result) => {
    setPunchResult(result)
    setScreen('success')
  }

  const handleSuccessDone = () => {
    setSelectedEmployee(null)
    setPunchResult(null)
    setScreen('kiosk')
  }

  const handleSetupComplete = () => {
    setScreen('kiosk')
  }

  if (screen === 'loading') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-white/50 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full h-full">
      {/* Admin Panel Overlay */}
      {showAdmin && (
        <AdminPanel onClose={() => setShowAdmin(false)} />
      )}

      {/* Main Screen Stack */}
      {!showAdmin && (
        <>
          {screen === 'setup' && (
            <SetupWizard onComplete={handleSetupComplete} />
          )}

          {screen === 'kiosk' && (
            <KioskScreen
              onEmployeeSelect={handleEmployeeSelect}
              onLogWork={handleLogWork}
              onLeaves={handleLeaves}
              onAdminOpen={() => setShowAdmin(true)}
            />
          )}

          {screen === 'confirm' && selectedEmployee && (
            <PunchConfirm
              employee={selectedEmployee}
              onPunchDone={handlePunchDone}
              onCancel={() => setScreen('kiosk')}
            />
          )}

          {screen === 'success' && punchResult && (
            <PunchSuccess
              employee={selectedEmployee}
              result={punchResult}
              onDone={handleSuccessDone}
            />
          )}

          {screen === 'tasklog' && selectedEmployee && (
            <TaskLogScreen
              employee={selectedEmployee}
              onDone={() => { setSelectedEmployee(null); setScreen('kiosk') }}
            />
          )}

          {screen === 'leaves' && selectedEmployee && (
            <LeaveScreen
              employee={selectedEmployee}
              onDone={() => { setSelectedEmployee(null); setScreen('kiosk') }}
            />
          )}
        </>
      )}
    </div>
  )
}
