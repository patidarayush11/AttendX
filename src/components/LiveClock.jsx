import { useState, useEffect } from 'react'
import { format } from 'date-fns'

export default function LiveClock({ className = '' }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className={`text-right ${className}`}>
      <p
        className="text-white text-3xl font-extrabold tabular-nums tracking-tight leading-none"
        style={{ textShadow: '0 0 18px rgba(99,91,246,0.45)' }}
      >
        {format(now, 'HH:mm')}<span className="text-brand-light text-xl align-top">{format(now, 'ss')}</span>
      </p>
      <p className="text-white/40 text-xs mt-1">
        {format(now, 'EEEE, MMMM d')}
      </p>
    </div>
  )
}
