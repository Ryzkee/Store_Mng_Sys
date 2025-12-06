import { useEffect } from 'react'
import { CheckCircle, XCircle, Info, AlertCircle, X } from 'lucide-react'

const Toast = ({ message, type = 'info', onClose, duration = 3000 }) => {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        onClose()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [duration, onClose])

  const icons = {
    success: CheckCircle,
    error: XCircle,
    info: Info,
    warning: AlertCircle,
  }

  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
    warning: 'bg-yellow-500',
  }

  const Icon = icons[type]

  return (
    <div className="fixed top-4 right-4 z-50 animate-slideIn">
      <div className={`${colors[type]} text-white rounded-lg shadow-lg p-4 min-w-[300px] flex items-center space-x-3`}>
        <Icon size={20} />
        <p className="flex-1">{message}</p>
        <button onClick={onClose} className="hover:opacity-80">
          <X size={18} />
        </button>
      </div>
    </div>
  )
}

export default Toast

