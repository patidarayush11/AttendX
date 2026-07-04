import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'

export default function PunchSuccess({ employee, result, onDone }) {
  const [countdown, setCountdown] = useState(4)
  const isIn = result.action === 'in'
  const isError = !result.success

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          clearInterval(interval)
          onDone()
          return 0
        }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [onDone])

  const formatTime = (isoStr) => {
    if (!isoStr) return '--:--'
    try { return format(parseISO(isoStr), 'h:mm:ss a') } catch { return isoStr }
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-900 relative overflow-hidden animate-fade-in">
      {/* Background */}
      <div className={`absolute inset-0 ${
        isError ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950' :
        isIn ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950' :
        'bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950'
      }`} />
      <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl opacity-20 ${
        isError ? 'bg-amber-500' : isIn ? 'bg-emerald-500' : 'bg-blue-500'
      }`} />

      <div className="relative z-10 text-center max-w-lg px-8 animate-bounce-in">
        {/* Icon */}
        <div className={`w-28 h-28 rounded-3xl flex items-center justify-center text-6xl mx-auto mb-8 shadow-2xl ${
          isError
            ? 'bg-amber-500/20 border-2 border-amber-500/40'
            : 'bg-white/10 border-2 border-white/20'
        }`}>
          {isError ? '⚠️' : isIn ? '✅' : '👋'}
        </div>

        {/* Message */}
        {isError ? (
          <>
            <h2 className="text-3xl font-bold text-amber-400 mb-3">Oops!</h2>
            <p className="text-white/70 text-lg mb-2">{result.message}</p>
          </>
        ) : (
          <>
            <h2 className="text-4xl font-bold text-white mb-3">
              {isIn ? 'Welcome in!' : 'See you later!'}
            </h2>
            <p className="text-white/60 text-xl mb-2">
              <span className="text-white font-semibold">{employee?.name}</span>
              {isIn ? ' has clocked in at' : ' has clocked out at'}
            </p>
            <p className={`text-3xl font-bold mb-2 ${isIn ? 'text-emerald-400' : 'text-blue-400'}`}>
              {formatTime(result.timestamp)}
            </p>
            {!isIn && result.hoursWorked && (
              <p className="text-white/50 text-base">
                Total time: <span className="text-white font-semibold">{result.hoursWorked} hrs</span>
              </p>
            )}
          </>
        )}

        {/* Countdown */}
        <div className="mt-10 flex flex-col items-center gap-3">
          {/* Circular countdown */}
          <div className="relative w-16 h-16">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <circle
                cx="32" cy="32" r="28"
                fill="none"
                stroke={isError ? '#f59e0b' : isIn ? '#10b981' : '#3b82f6'}
                strokeWidth="4"
                strokeDasharray={`${2 * Math.PI * 28}`}
                strokeDashoffset={`${2 * Math.PI * 28 * (1 - countdown / 4)}`}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.9s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-white text-xl font-bold">{countdown}</span>
            </div>
          </div>
          <p className="text-white/30 text-sm">Returning to kiosk...</p>
        </div>

        {/* Manual return */}
        <button
          onClick={onDone}
          className="mt-6 px-6 py-2 text-white/40 hover:text-white/70 text-sm transition-colors"
        >
          Tap anywhere to return now
        </button>
      </div>
    </div>
  )
}
