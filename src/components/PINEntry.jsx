import { useState } from 'react'

const NUMPAD = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['⌫', '0', '✓'],
]

export default function PINEntry({ onSubmit, error }) {
  const [pin, setPin] = useState('')

  const handleKey = (key) => {
    if (key === '⌫') {
      setPin(p => p.slice(0, -1))
    } else if (key === '✓') {
      if (pin.length === 4) {
        onSubmit(pin)
        setPin('')
      }
    } else if (pin.length < 4) {
      const newPin = pin + key
      setPin(newPin)
      if (newPin.length === 4) {
        // Auto-submit after a short delay so last dot renders
        setTimeout(() => {
          onSubmit(newPin)
          setPin('')
        }, 150)
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* PIN Dots */}
      <div className="flex gap-3">
        {[0, 1, 2, 3].map(i => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
              i < pin.length
                ? 'bg-indigo-400 border-indigo-400 scale-110'
                : 'bg-transparent border-white/30'
            }`}
          />
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-2 bg-red-500/20 border border-red-500/30 rounded-xl text-red-300 text-sm text-center w-full">
          {error}
        </div>
      )}

      {/* Numpad */}
      <div className="grid grid-cols-3 gap-2 w-48">
        {NUMPAD.flat().map(key => (
          <button
            key={key}
            onClick={() => handleKey(key)}
            disabled={key === '✓' && pin.length !== 4}
            className={`
              h-14 rounded-xl font-bold text-lg transition-all duration-150 active:scale-90
              ${key === '✓'
                ? pin.length === 4
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                  : 'bg-white/5 text-white/20 cursor-not-allowed'
                : key === '⌫'
                  ? 'bg-white/10 hover:bg-white/20 text-white/60 text-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:border-white/20'
              }
            `}
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  )
}
