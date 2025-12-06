import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Settings,
  Menu,
  X,
  CreditCard
} from 'lucide-react'

const Sidebar = ({ isOpen, setIsOpen }) => {
  const [storeName, setStoreName] = useState('Store')

  useEffect(() => {
    // Load store name from localStorage
    const loadStoreName = () => {
      const savedSettings = localStorage.getItem('storeSettings')
      if (savedSettings) {
        try {
          const settings = JSON.parse(savedSettings)
          setStoreName(settings.storeName || 'Store')
        } catch (error) {
          console.error('Error parsing store settings:', error)
          setStoreName('Store')
        }
      } else {
        setStoreName('Store')
      }
    }

    // Load on mount
    loadStoreName()

    // Listen for storage changes (when settings are updated)
    const handleStorageChange = (e) => {
      if (e.key === 'storeSettings') {
        loadStoreName()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    
    // Also listen for custom event (for same-tab updates)
    window.addEventListener('storeSettingsUpdated', loadStoreName)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('storeSettingsUpdated', loadStoreName)
    }
  }, [])

  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/products', icon: Package, label: 'Products' },
    { path: '/sales', icon: ShoppingCart, label: 'Sales' },
    {path: '/credits', icon: CreditCard, label: 'Credits'},
    { path: '/settings', icon: Settings, label: 'Settings' },
  ]

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-700">
          <h1 className="text-2xl font-bold text-primary-600 dark:text-primary-400 truncate">
            {storeName}
          </h1>
          <button
            onClick={() => setIsOpen(false)}
            className="lg:hidden text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="mt-6 px-3">
          {menuItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center px-4 py-3 mb-2 rounded-lg transition-colors duration-200 ${
                    isActive
                      ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`
                }
                onClick={() => setIsOpen(false)}
              >
                <Icon size={20} className="mr-3" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </aside>
    </>
  )
}

export default Sidebar

