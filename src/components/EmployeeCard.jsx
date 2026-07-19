// EmployeeCard — used in the Kiosk grid
// Shows employee name, department, and current status (in/out)

export default function EmployeeCard({ employee, status, onClick }) {
  const isIn = status === 'in'

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  }

  const avatarColors = [
    'from-violet-500 to-indigo-600',
    'from-indigo-500 to-cyan-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-pink-500 to-rose-600',
    'from-cyan-500 to-blue-600',
    'from-teal-500 to-green-600',
    'from-purple-500 to-violet-600',
  ]
  const avatarColor = avatarColors[employee.id % avatarColors.length]

  return (
    <button
      onClick={onClick}
      className={`
        group relative flex flex-col items-center p-5 rounded-2xl border transition-all duration-300
        hover:scale-105 hover:-translate-y-1 active:scale-95 cursor-pointer text-center
        ${isIn
          ? 'bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20 hover:border-emerald-400/50 hover:shadow-xl hover:shadow-emerald-500/20 glow-pulse'
          : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/20'
        }
      `}
    >
      {/* Status indicator dot */}
      {isIn && (
        <span className="absolute top-3 right-3 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
        </span>
      )}

      {/* Avatar */}
      <div className={`
        w-16 h-16 rounded-2xl bg-gradient-to-br ${avatarColor}
        flex items-center justify-center text-xl font-bold text-white mb-3
        shadow-lg group-hover:shadow-xl transition-shadow
        ${isIn ? 'ring-2 ring-emerald-400/50 ring-offset-2 ring-offset-slate-900/0' : ''}
      `}>
        {getInitials(employee.name)}
      </div>

      {/* Name */}
      <p className="text-white font-semibold text-sm leading-tight mb-1 line-clamp-2">
        {employee.name}
      </p>

      {/* Department */}
      {employee.department && (
        <p className="text-white/40 text-xs truncate w-full">
          {employee.department}
        </p>
      )}

      {/* Status */}
      <div className={`mt-2 text-xs font-semibold px-2.5 py-1 rounded-full ${
        isIn
          ? 'bg-emerald-500/20 text-emerald-300'
          : 'bg-white/10 text-white/30'
      }`}>
        {isIn ? 'Tap to Clock Out' : 'Tap to Clock In'}
      </div>
    </button>
  )
}
