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

// Return the kiosk to a clean state after this many ms of no user activity.
const IDLE_MS = 90000

export default function App() {
  const [screen, setScreen] = useState('loading')
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [punchResult, setPunchResult] = useState(null)
  const [showAdmin, setShowAdmin] = useState(false)
  // Bumped on idle to force-remount KioskScreen, clearing any open modal.
  const [kioskKey, setKioskKey] = useState(0)

  useEffect(() => {
    window.electronAPI.settings.isSetupComplete().then(complete => {
      setScreen(complete ? 'kiosk' : 'setup')
    })

    const cleanup = window.electronAPI.onAdminOpen(() => {
      setShowAdmin(true)
    })

    return cleanup
  }, [])

  // Idle auto-return: after inactivity, drop back to a fresh kiosk grid.
  // Skipped during first-run setup and while the app is still loading.
  useEffect(() => {
    if (screen === 'loading' || screen === 'setup') return
    let timer
    const resetTimer = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        setShowAdmin(false)
        setSelectedEmployee(null)
        setPunchResult(null)
        setScreen('kiosk')
        setKioskKey(k => k + 1)
      }, IDLE_MS)
    }
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel']
    events.forEach(e => window.addEventListener(e, resetTimer, { passive: true }))
    resetTimer()
    return () => {
      clearTimeout(timer)
      events.forEach(e => window.removeEventListener(e, resetTimer))
    }
  }, [screen, showAdmin])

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
              key={kioskKey}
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
