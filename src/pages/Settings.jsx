import { useState, useEffect, useRef } from 'react'
import { Save, Store, MapPin, Percent, Tag, Package, CreditCard, Download, Upload } from 'lucide-react'
import Button from '../components/Button'
import Toast from '../components/Toast'
import { ExportProducts, ImportProducts, ExportCredits, ImportCredits, ExportPreviousYearIncome, DeletePreviousYearIncome } from '../services/exportImport'

const Settings = () => {
  const [formData, setFormData] = useState({
    storeName: '',
    storeAddress: '',
    taxRate: '',
    discountRate: '', 
  })
  const [isLoading, setIsLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const productFileInputRef = useRef(null)
  const creditFileInputRef = useRef(null)

  useEffect(() => {
    // Load saved settings from localStorage
    const savedSettings = localStorage.getItem('storeSettings')
    if (savedSettings) {
      setFormData(JSON.parse(savedSettings))
    } else {
      // Default values
      setFormData({
        storeName: '',
        storeAddress: '',
        taxRate: '',
        discountRate: '',
      })
    }
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setIsLoading(true)

    // Simulate API call
    setTimeout(() => {
      localStorage.setItem('storeSettings', JSON.stringify(formData))
      setIsLoading(false)
      setToast({ message: 'Settings saved successfully!', type: 'success' })
      
      // Dispatch custom event to update Sidebar
      window.dispatchEvent(new Event('storeSettingsUpdated'))
    }, 1000)
  }

  // Export Products
  const handleExportProducts = async () => {
    try {
      const result = await ExportProducts()
      if (result.success) {
        setToast({ message: 'Products exported successfully!', type: 'success' })
      } else {
        setToast({ message: result.error || 'Failed to export products', type: 'error' })
      }
    } catch (error) {
      console.error('Export error:', error)
      setToast({ message: 'An error occurred while exporting products', type: 'error' })
    }
  }

  // Import Products
  const handleImportProducts = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.name.endsWith('.csv')) {
      setToast({ message: 'Please select a CSV file', type: 'error' })
      return
    }

    try {
      setIsLoading(true)
      const result = await ImportProducts(file)
      if (result.success) {
        setToast({ 
          message: `Products imported successfully! ${result.imported} imported, ${result.skipped} skipped.`, 
          type: 'success' 
        })
        // Refresh the page or reload products
        window.location.reload()
      } else {
        setToast({ message: result.error || 'Failed to import products', type: 'error' })
      }
    } catch (error) {
      console.error('Import error:', error)
      setToast({ message: 'An error occurred while importing products', type: 'error' })
    } finally {
      setIsLoading(false)
      // Reset file input
      if (productFileInputRef.current) {
        productFileInputRef.current.value = ''
      }
    }
  }

  // Export Credits
  const handleExportCredits = async () => {
    try {
      const result = await ExportCredits()
      if (result.success) {
        setToast({ message: 'Credits exported successfully!', type: 'success' })
      } else {
        setToast({ message: result.error || 'Failed to export credits', type: 'error' })
      }
    } catch (error) {
      console.error('Export error:', error)
      setToast({ message: 'An error occurred while exporting credits', type: 'error' })
    }
  }

  // Import Credits
  const handleImportCredits = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.name.endsWith('.csv')) {
      setToast({ message: 'Please select a CSV file', type: 'error' })
      return
    }

    try {
      setIsLoading(true)
      const result = await ImportCredits(file)
      if (result.success) {
        setToast({ 
          message: `Credits imported successfully! ${result.imported} imported, ${result.skipped} skipped.`, 
          type: 'success' 
        })
        // Refresh the page or reload credits
        window.location.reload()
      } else {
        setToast({ message: result.error || 'Failed to import credits', type: 'error' })
      }
    } catch (error) {
      console.error('Import error:', error)
      setToast({ message: 'An error occurred while importing credits', type: 'error' })
    } finally {
      setIsLoading(false)
      // Reset file input
      if (creditFileInputRef.current) {
        creditFileInputRef.current.value = ''
      }
    }
  }

  // Download and Delete Previous Year Income Data
  const handleDownloadPreviousYearIncome = async () => {
    try {
      setIsLoading(true)
      
      // First, export the previous year's data
      const exportResult = await ExportPreviousYearIncome()
      if (!exportResult.success) {
        setToast({ 
          message: exportResult.error || 'Failed to export previous year income data', 
          type: 'error' 
        })
        return
      }

      // Then, delete the previous year's data
      const deleteResult = await DeletePreviousYearIncome()
      if (deleteResult.success) {
        setToast({ 
          message: `Previous year income data exported and deleted successfully! ${deleteResult.deleted} records deleted.`, 
          type: 'success' 
        })
        // Refresh the page to update any displays
        window.location.reload()
      } else {
        setToast({ 
          message: `Data exported but failed to delete: ${deleteResult.error}`, 
          type: 'warning' 
        })
      }
    } catch (error) {
      console.error('Download/Delete Previous Year Income error:', error)
      setToast({ message: 'An error occurred while processing previous year income data', type: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your store settings and preferences</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className='flex space-x-5'>
            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <Store size={18} className="mr-2" />
                Store Name *
              </label>
              <input
                type="text"
                name="storeName"
                required
                value={formData.storeName}
                onChange={handleChange}
                className="input-field text-black py-2 rounded-md px-2 border"
                placeholder="Enter store name"
              />
            </div>

            <div>
              <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                <MapPin size={18} className="mr-2" />
                Store Address *
              </label>
              <input
                name="storeAddress"
                required
                value={formData.storeAddress}
                onChange={handleChange}
                className="input-field text-black py-2 rounded-md px-2 border"
                rows="3"
                placeholder="Enter store address"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto"
            >
              <Save size={20} className="mr-2 inline" />
              {isLoading ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </form>
      </div>

      <div className='card space-y-4'>
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Data Management</h2>
        <div className='flex flex-wrap gap-4'>
          {/* Products Section */}
          <div className='card space-y-3 p-4 min-w-[200px]'>
            <div className='flex items-center space-x-2'>
              <Package size={20} className="text-blue-500"/>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">Products</h3>
            </div>
            <div className='flex flex-col space-y-2'>
              <button 
                onClick={handleExportProducts}
                disabled={isLoading}
                className='flex items-center justify-center gap-2 py-2 px-4 text-white bg-blue-500 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
              >
                <Download size={16} />
                Export CSV
              </button>
              <label className='flex items-center justify-center gap-2 py-2 px-4 text-white bg-green-500 dark:bg-green-600 hover:bg-green-600 dark:hover:bg-green-700 rounded-lg transition-colors cursor-pointer'>
                <Upload size={16} />
                Import CSV
                <input
                  ref={productFileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleImportProducts}
                  className="hidden"
                  disabled={isLoading}
                />
              </label>
            </div>
          </div>

          {/* Credits Section */}
          <div className='card space-y-3 p-4 min-w-[200px]'>
            <div className='flex items-center space-x-2'>
              <CreditCard size={20} className="text-purple-500"/>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">Credits</h3>
            </div>
            <div className='flex flex-col space-y-2'>
              <button 
                onClick={handleExportCredits}
                disabled={isLoading}
                className='flex items-center justify-center gap-2 py-2 px-4 text-white bg-blue-500 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
              >
                <Download size={16} />
                Export CSV
              </button>
              <label className='flex items-center justify-center gap-2 py-2 px-4 text-white bg-green-500 dark:bg-green-600 hover:bg-green-600 dark:hover:bg-green-700 rounded-lg transition-colors cursor-pointer'>
                <Upload size={16} />
                Import CSV
                <input
                  ref={creditFileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleImportCredits}
                  className="hidden"
                  disabled={isLoading}
                />
              </label>
            </div>
          </div>
          {/* Yearly Income Data Section */}
          <div className='card space-y-3 p-4 min-w-[200px]'>
            <div className='flex items-center space-x-2'>
              <Tag size={20} className="text-orange-500"/>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">Yearly Data</h3>
            </div>
            <div className='flex flex-col space-y-2'>
              <button 
                onClick={handleDownloadPreviousYearIncome}
                disabled={isLoading}
                className='flex items-center justify-center gap-2 py-2 px-4 text-white bg-orange-500 dark:bg-orange-600 hover:bg-orange-600 dark:hover:bg-orange-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
              >
                <Download size={16} />
                Download Previous Year
              </button>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Exports and deletes previous year's income data
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Settings Section */}
      <div className="card">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">Additional Information</h2>
        <div className="space-y-4 text-sm text-gray-600 dark:text-gray-400">
          <p>
            <strong className="text-gray-900 dark:text-gray-100">Store Management:</strong> All settings are saved
            locally in your browser. In a production environment, these would be stored securely on a server.
          </p>
          <p>
            <strong className="text-gray-900 dark:text-gray-100">Tax & Discount:</strong> These rates will be applied
            to calculations throughout the application. You can override them for individual transactions.
          </p>
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

export default Settings

