import { useState, useEffect } from 'react'
import { Plus, Search, Calendar, Filter, DollarSign, PhilippinePeso } from 'lucide-react'
import Modal from '../components/Modal'
import Button from '../components/Button'
import Toast from '../components/Toast'
import {AllProduct} from '../services/product'
import {GetAllSales, AddSales, UpdateQtyProduct, ClearAllSalesData} from '../services/sales'
import {DailyReports, AllDailyReports} from '../services/income'

const Sales = () => {
  const [sales, setSales] = useState([])
  const [filteredSales, setFilteredSales] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [dateFilter, setDateFilter] = useState('all')
  const [toast, setToast] = useState(null)
  const [customerModel, getCustomerModel] = useState('');
  const [typeOfWsale, getTypeOfWsale] = useState('');
  const [formData, setFormData] = useState({
    productId: '',
    quantity: '',
    paymentMethod: 'cash',
  })
  const [getAllProduct, setGetAllProduct] = useState([]); // not mockdata
  const [allSales, setAllSales] = useState([]); // not mockdata
  const [allDailyReports, setAllDailyReports] = useState([])

  useEffect(() => {
    AllProduct(setGetAllProduct);
    GetAllSales(setAllSales);
    AllDailyReports(setAllDailyReports);
  },[])

  // Mock data
  useEffect(() => {
    const mockSales = []
    setSales(mockSales)
    setFilteredSales(mockSales)
  }, [])

  useEffect(() => {
    let filtered = [...allSales]

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (s) =>
          s.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Date filter
    if (dateFilter !== 'all') {
      const today = new Date()
      const filterDate = new Date()
      
      if (dateFilter === 'today') {
        filtered = filtered.filter((s) => s.date === today.toISOString().split('T')[0])
      } else if (dateFilter === 'week') {
        filterDate.setDate(today.getDate() - 7)
        filtered = filtered.filter((s) => new Date(s.date) >= filterDate)
      } else if (dateFilter === 'month') {
        filterDate.setMonth(today.getMonth() - 1)
        filtered = filtered.filter((s) => new Date(s.date) >= filterDate)
      }
    }

    setFilteredSales(filtered)
  }, [searchTerm, dateFilter, allSales])

  const handleOpenModal = () => {
    setFormData({
      productId: '',
      quantity: '',
      paymentMethod: 'cash',
    })
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setFormData({
      productId: '',
      quantity: '',
      paymentMethod: 'cash',
    })
    setSales([]);
  }

  const calculateTotal = () => {
    if (!formData.productId || !formData.quantity) return 0
    const product = getAllProduct.find((p) => p.id === parseInt(formData.productId))
    if (!product) return 0
    if (!customerModel) return 0
    const total = customerModel == 'retail' ? 
                                    product.productPriceRetail * parseFloat(formData.quantity) : 
                                    (product.productPriceWholesale / parseInt(typeOfWsale)) * parseFloat(formData.quantity)
    return total;
  } 

  const handleSubmit = (e) => {
    e.preventDefault()
    const product = getAllProduct.find((p) => p.id === parseInt(formData.productId))
    if (!product) return

    // Get user from localStorage
    const user = JSON.parse(localStorage.getItem('user'))
    if (!user || !user.id) {
      setToast({ message: 'User not found. Please login again.', type: 'error' })
      return
    }

    const newSale = {
      id: sales.length + 1,
      userId: user.id,
      productId: parseInt(formData.productId),
      date: new Date().toISOString(),
      product: product.productName,
      quantity: parseInt(formData.quantity),
      total: calculateTotal(),
      paymentMethod: formData.paymentMethod,
    }

    setSales([newSale, ...sales])
    setToast({ message: 'Sale recorded successfully!', type: 'success' })
    // handleCloseModal()
    setFormData({
      productId: '',
      quantity: '',
      paymentMethod: 'cash',
    })
    getCustomerModel('')
    getTypeOfWsale('')
  }

  const handleSaveData = async (e) => {
    e.preventDefault()

    if (!sales || sales.length === 0) {
      setToast({ message: 'No sales to save', type: 'error' })
      return
    }

    try {
      const result = await AddSales(sales)
      
      if (result.success) {
        setToast({ message: `${sales.length} sale(s) saved successfully!`, type: 'success' })
        setSales([])
        setFilteredSales([])
        setIsModalOpen(false)
        // Refresh sales data from database
        GetAllSales(setAllSales)

        UpdateQtyProduct(sales);
      } else {
        setToast({ message: result.error || 'Failed to save sales', type: 'error' })
      }
    } catch (error) {
      console.error('Error saving sales:', error)
      setToast({ message: 'An error occurred while saving sales', type: 'error' })
    }
  }

  // remove product in the list of sales
  const handleRemoveSale = (id) => {
    const confirmed = window.confirm('Remove this sale from the list?')
    if (!confirmed) return

    setSales((prevSales) => prevSales.filter((sale) => sale.id !== id))
  }

  // total sales
  const totalSales = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0)
  const dailySales = filteredSales
    .filter((s) => new Date(s.createdDate).toISOString().split('T')[0] === new Date().toISOString().split('T')[0])
    .reduce((sum, sale) => sum + sale.totalAmount, 0)

  // formatdate
  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  // save daily reports
  const saveDailyReports = async () => {
    const date = new Date().toISOString();
    const dailyTotals = allSales.reduce((total, count) => total + count.totalAmount, 0);

    const data = {
      date: date,
      totalAmount: dailyTotals,
    }

    // Pass data directly instead of dailyReports (which hasn't updated yet)
    const result = await DailyReports(data);
    if (result?.success) {
      // Refresh the daily reports list after successful save
      AllDailyReports(setAllDailyReports);
    }
  }

  // download file
  const handleToDownloadFile = () => {
    if (!allSales || allSales.length === 0) {
      alert("No Data to Download!");
      return;
    }

    // header
    const headers = [
      "Id", "User Id", "Product Id", "Product Name", "Quantity", "Total Amount", "Updated Date", "Created Date",
    ]

    // rows
    const rows = allSales.map((sales) => {
      return [
        sales.id,
        sales.userId,
        sales.productId,
        sales.productName,
        sales.quantity,
        sales.totalAmount,
        sales.updatedDate,
        sales.createdDate,
      ]
    })

    // Combine headers and rows
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    // Create blob and download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute("download", `DailySales_${new Date().toDateString() || "report"}.csv`);
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    saveDailyReports();

    ClearAllSalesData();
    setToast({ message: `${allSales.length} sale(s) Deleted!`, type: 'info' })
    GetAllSales(setAllSales);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Sales</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage and track your sales</p>
        </div>
        <button onClick={handleOpenModal} className='card py-3 bg-green-400 dark:bg-green-600'>
          <Plus size={20} className="mr-2 inline" />
          Add Sale
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Sales</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-2">
              ₱ {totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-blue-500 p-3 rounded-lg">
              <PhilippinePeso className="text-white" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Today's Sales</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-2">
              ₱ {dailySales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-green-500 p-3 rounded-lg">
              <Calendar className="text-white" size={24} />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Transactions</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-2">
                {filteredSales.length}
              </p>
            </div>
            <div className="bg-purple-500 p-3 rounded-lg">
              <Filter className="text-white" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search sales..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10 py-2 px-2 text-black border rounded-lg"
            />
          </div>
          {/* download todays sales */}
          <div className="relative">
            <button 
              className='card py-2 bg-red-400 dark:bg-red-600'
              onClick={handleToDownloadFile}  
            >Download CSV File</button>
          </div>
        </div>
      </div>

      {/* Sales Table */}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Date</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Product</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Quantity</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Total</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Payment Method</th>
            </tr>
          </thead>
          <tbody>
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No sales found
                </td>
              </tr>
            ) : (
              filteredSales.map((sale) => (
                <tr
                  key={sale.id}
                  className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100">{formatDate(sale.createdDate)}</td>
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100 font-medium">{sale.productName}</td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{sale.quantity}</td>
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100 font-semibold">
                  ₱{" "}{(sale.totalAmount).toFixed(2)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        sale.paymentMethod === 'card'
                          ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                          : 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                      }`}
                    >
                      {sale.paymentMethod.charAt(0).toUpperCase() + sale.paymentMethod.slice(1)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Sale Modal */}
      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title="Add New Sale">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Product *
              </label>
              <select
                required
                value={formData.productId}
                onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                className="input-field text-black py-2 px-2 rounded-lg w-full border"
              >
                <option value="">Select a product</option>
                {getAllProduct.filter(p => !sales.some((s) => s.productId === p.id)).map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.productName}
                  </option>
                ))}
              </select>
            </div>
            <div className='flex space-x-5'>
              <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Customer Model *
              </label>
              <select 
                required
                value={customerModel}
                onChange={(e) => getCustomerModel(e.target.value)}
                className="input-field text-black py-2 px-2 rounded-lg border"
              >
                <option value="">Select a Model</option>
                <option value="retail">Retail</option>
                <option value="wholesale">WholeSale</option>
              </select>
              </div>

              <div className={`${customerModel === 'retail' || customerModel === '' ? 'hidden' : 'block'}`}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Type of WholeSale *
              </label>
              <select
                required={customerModel === 'wholesale' ? true : false}
                value={typeOfWsale}
                onChange={(e) => getTypeOfWsale(e.target.value)}
                className="input-field text-black py-2 px-2 rounded-lg border"
              >
                <option value="">Select Type</option>
                <option value="12">12doz</option>
                <option value="10">10doz</option>
                <option value="8">8doz</option>
              </select>
              </div>

            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Quantity *
              </label>
              <div className='flex items-center gap-2'>
                <input
                  type="number"
                  required
                  min="1"
                  max={
                    getAllProduct.find((p)=> p.id === Number(formData.productId))?.productStock || 0
                  }
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="input-field text-black py-2 px-2 rounded-lg border"
                  placeholder="Enter quantity"
                />
                {
                    getAllProduct.find((p) => p.id === parseInt(formData.productId)) && getAllProduct.find((p) => p.id === parseInt(formData.productId)).productStock > 0 ? (
                    <p className="text-md text-gray-600 dark:text-gray-400 mb-1">
                      Stock: {getAllProduct.find((p) => p.id === parseInt(formData.productId)).productStock}
                    </p> ) : ( <p className="text-md text-red-600 dark:text-red-400 mb-1">Stock: 0</p> )
                }
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Payment Method *
              </label>
              <select
                required
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                className="input-field text-black py-2 px-2 rounded-lg border"
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
              </select>
            </div>
          </div>
          {formData.productId && formData.quantity && (
            <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Amount</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              ₱ {calculateTotal().toLocaleString(undefined, { 
                  minimumFractionDigits: 2, 
                  maximumFractionDigits: 2 
                })}
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <button type="submit" className='card py-2 bg-green-500 dark:bg-green-500'>Add Sale</button>
          </div>
        </form>
        <div className='border mt-5'>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Date</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Product</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Quantity</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Total</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Payment Method</th>
            </tr>
          </thead>
          <tbody>
            {sales.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No sales found
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <tr
                  key={sale.id}
                  className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleRemoveSale(sale.id)}
                >
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100">{formatDate(sale.date)}</td>
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100 font-medium">{sale.product}</td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{sale.quantity}</td>
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100 font-semibold">
                    ₱ {sale.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                        sale.paymentMethod === 'card'
                          ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                          : 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                      }`}
                    >
                      {sale.paymentMethod.charAt(0).toUpperCase() + sale.paymentMethod.slice(1)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
        <div className='mt-2 flex justify-between'>
          <div className='card py-2'>
            <p className='text-xl font-bold text-red-400 '>Total: ₱ {" "}
              {sales.reduce((total, perAmount) => { 
                return total + perAmount.total}, 0).toLocaleString(undefined, { 
                  minimumFractionDigits: 2, 
                  maximumFractionDigits: 2 
                })}
            </p>
          </div>
          <button 
            className='card py-2 bg-blue-500 dark:bg-blue-500'
            onClick={handleSaveData}
            disabled={sales.length === 0}
            >Save</button>
        </div>
      </Modal>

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

export default Sales

