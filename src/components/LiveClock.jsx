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
      <p className="text-white text-2xl font-bold tabular-nums tracking-tight">
        {format(now, 'HH:mm:ss')}
      </p>
      <p className="text-white/40 text-xs mt-0.5">
        {format(now, 'EEEE, MMMM d')}
      </p>
    </div>
  )
}
