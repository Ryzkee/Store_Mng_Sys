import { useState, useEffect } from 'react'
import { Plus, Search, Edit, Trash2, Barcode, Filter } from 'lucide-react'
import Modal from '../components/Modal'
import Button from '../components/Button'
import Toast from '../components/Toast'
import { addProduct, AllProduct, UpdateProduct } from '../services/product'


const Products = ({user}) => {
  const [products, setProducts] = useState([])
  const [filteredProducts, setFilteredProducts] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [toast, setToast] = useState(null)
  const [formData, setFormData] = useState({
    id: null,
    userId: '',
    name: '',
    barcode: '',
    investment: '',
    priceRetail: '',
    priceWholeSale: '',
    stock: '',
  })
  const [getAllProduct, setGetAllProduct] = useState([]);

  useEffect(() => {
    AllProduct(setGetAllProduct);
    setFilteredProducts(getAllProduct)
  },[])

  useEffect(() => {
    setFormData(prev => ({ ...prev, userId: user.id }));
  }, [user.id]);

  useEffect(() => {
    let filtered = [...getAllProduct]

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.productBarcode.includes(searchTerm)
      )
    }

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'name') return a.productName.localeCompare(b.productName)
      if (sortBy === 'price') return a.productPriceRetail - b.productPriceRetail
      if (sortBy === 'stock') return a.productStock - b.productStock
      return 0
    })

    setFilteredProducts(filtered)
  }, [searchTerm, sortBy, getAllProduct])

  const handleOpenModal = (product = null) => {
    if (product) {
      setEditingProduct(product)
      setFormData(prev => ({
        ...prev,
        id: product.id,
        userId: product.userId || prev.userId || user.id,
        name: product.productName || '',
        barcode: product.productBarcode || '',
        investment: product.investmentPrice || '',
        priceRetail: product.productPriceRetail || '',
        priceWholeSale: product.productPriceWholesale || '',
        stock: product.productStock || '',
      }))
    } else {
      setEditingProduct(null)
      setFormData(prev => ({
        ...prev,
        id: null,
        userId: prev.userId || user.id,  // keep or set userId
        name: '',
        barcode: '',
        investment: '',
        priceRetail: '',
        priceWholeSale: '',
        stock: '',
      }))
    }
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingProduct(null)
    setFormData(prev => ({
      ...prev,
      id: null,
      userId: prev.userId || user.id,   // keep or set userId
      name: '',
      barcode: '',
      investment: '',
      priceRetail: '',
      priceWholeSale: '',
      stock: '',
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (editingProduct) {
      const updateResult = await UpdateProduct(formData)
      if (updateResult.success) {
        setToast({ message: 'Product updated successfully!', type: 'success' })
        alert('Product updated successfully!');
        await AllProduct(setGetAllProduct)
      } else {
        setToast({ message: updateResult.error || 'Failed to update product', type: 'error' })
        return
      }
    } else {
      const addProd = await addProduct(formData);
      if(addProd.success){
        setToast({ message: 'Product added successfully!', type: 'success' })
        await AllProduct(setGetAllProduct)
        setFormData(prev => ({
          ...prev,
          id: null,
          userId: prev.userId || user.id,
          name: '',
          barcode: '',
          investment: '',
          priceRetail: '',
          priceWholeSale: '',
          stock: '',
        }))
      } else {
        alert('Product already exist!');
      }
    }
    handleCloseModal()
  }

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      setProducts(products.filter((p) => p.id !== id))
      setToast({ message: 'Product deleted successfully!', type: 'success' })
    }
  }

  const getStockColor = (stock) => {
    if (stock < 10) return 'text-red-600 dark:text-red-400'
    if (stock < 30) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-green-600 dark:text-green-400'
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Products</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your store products</p>
        </div>
        <button 
          onClick={() => handleOpenModal()} 
          className='py-2 bg-green-500 card dark:bg-green-500'>
          <Plus size={20} className="mr-2 inline" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10 py-2 text-black border rounded-md"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field pl-10 pr-8 py-2 dark:text-gray-800 border rounded-md"
            >
              <option value="name">Sort by Name</option>
              <option value="price">Sort by Price</option>
              <option value="stock">Sort by Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Name</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Barcode</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Retail Price</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Wsale Price</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Stock</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-900 dark:text-gray-100">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No products found
                </td>
              </tr>
            ) : (
              filteredProducts.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100 font-medium">{product.productName}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <Barcode size={16} className="text-gray-400" />
                      <span className="text-gray-600 dark:text-gray-400 font-mono text-sm">{product.productBarcode}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100">₱{(product.productPriceRetail)}</td>
                  <td className="py-3 px-4 text-gray-900 dark:text-gray-100">₱{(product.productPriceWholesale)}</td>
                  <td className={`py-3 px-4 font-semibold ${getStockColor(product.productStock)}`}>
                    {product.productStock}
                  </td> 
                  <td className="py-3 px-4">
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => handleOpenModal(product)}
                        className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900 rounded-lg transition-colors"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value.toUpperCase()})}
              className="input-field border w-full py-2 px-2 text-black dark:text-black"
              placeholder="Enter product name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Barcode *
            </label>
            <input
              type="text"
              required
              value={formData.barcode}
              onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
              className="input-field w-full py-2 border px-2 text-black dark:text-black"
              placeholder="Enter barcode"
            />
            {formData.barcode && (
              <div className="mt-2 p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                <Barcode size={20} className="text-gray-400 mb-1" />
                <p className="text-sm font-mono text-gray-600 dark:text-gray-400">{formData.barcode}</p>
              </div>
            )}
          </div>
            
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Investment *
            </label>
            <input
              required
              type='number'
              value={formData.investment}
              onChange={(e) => setFormData({ ...formData, investment: e.target.value })}
              className="input-field px-2 py-2 border text-black dark:text-black"
              rows="3"
              placeholder="Enter Investment Price"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Retail Price (₱) *
              </label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                value={formData.priceRetail}
                onChange={(e) => setFormData({ ...formData, priceRetail: e.target.value })}
                className="input-field border py-2 px-2 text-black dark:text-black"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                WholeSale Price *
              </label>
              <input
                type="number"
                required
                min="0"
                value={formData.priceWholeSale}
                onChange={(e) => setFormData({ ...formData, priceWholeSale: e.target.value })}
                className="input-field border py-2 px-2 text-black dark:text-black"
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Stock *
            </label>
            <input
              required
              type='number'
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
              className="input-field px-2 py-2 border text-black dark:text-black"
              rows="3"
              placeholder="0"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button className='card bg-red-500 dark:bg-red-500' type="button" variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <button type="submit" className='card bg-green-500 dark:bg-green-500'>{editingProduct ? 'Update' : 'Add'} Product</button>
          </div>
        </form>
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

export default Products

