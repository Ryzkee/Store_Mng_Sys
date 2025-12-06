import { useState, useEffect } from 'react';
import { Plus, Search, User, PhilippinePeso, Users, DollarSign } from 'lucide-react';
import Modal from '../components/Modal';
import Button from '../components/Button';
import Toast from '../components/Toast';
import { GetAllCredits, AddCredit, DeleteCredit, GetCreditById, GetAllPayments, AddPayment, DeletePayment, DeleteAllPersonData, UpdateProductStockOnCredit, RestoreProductStockOnCreditDelete } from '../services/credits';
import { AllProduct } from '../services/product';
import db from '../database/db';

const Credits = () => {
    const [credits, setCredits] = useState([]);
    const [filteredCredits, setFilteredCredits] = useState([]);
    const [payments, setPayments] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedPerson, setSelectedPerson] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [toast, setToast] = useState(null);
    const [getAllProduct, setGetAllProduct] = useState([]);
    const [formData, setFormData] = useState({
        fullName: '',
        productId: '',
        product: '',
        quantities: '',
        totalAmount: '',
    });
    const [paymentData, setPaymentData] = useState({
        amount: '',
    });

    useEffect(() => {
        GetAllCredits(setCredits);
        GetAllPayments(setPayments);
        AllProduct(setGetAllProduct);
    }, []);

    useEffect(() => {
        let filtered = [...credits];

        // Search filter
        if (searchTerm) {
            filtered = filtered.filter(
                (c) =>
                    c.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    c.product.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        setFilteredCredits(filtered);
    }, [searchTerm, credits]);

    // Group credits by person and calculate totals
    const groupedCredits = filteredCredits.reduce((acc, credit) => {
        if (!acc[credit.fullName]) {
            acc[credit.fullName] = {
                fullName: credit.fullName,
                totalAmount: 0,
                items: [],
            };
        }
        acc[credit.fullName].totalAmount += credit.totalAmount;
        acc[credit.fullName].items.push(credit);
        return acc;
    }, {});

    // Group payments by person
    const groupedPayments = payments.reduce((acc, payment) => {
        if (!acc[payment.fullName]) {
            acc[payment.fullName] = {
                fullName: payment.fullName,
                totalPaid: 0,
                items: [],
            };
        }
        acc[payment.fullName].totalPaid += payment.amount;
        acc[payment.fullName].items.push(payment);
        return acc;
    }, {});

    // Calculate remaining balance for each person
    const peopleCredits = Object.values(groupedCredits).map(person => {
        const personPayments = groupedPayments[person.fullName] || { totalPaid: 0, items: [] };
        return {
            ...person,
            totalPaid: personPayments.totalPaid,
            remainingBalance: person.totalAmount - personPayments.totalPaid,
            paymentItems: personPayments.items,
        };
    });

    // Get all unique names from credits for autocomplete
    const allUniqueNames = [...new Set(credits.map(credit => credit.fullName))];
    
    // Filter names based on input for autocomplete suggestions
    const filteredNames = formData.fullName
        ? allUniqueNames.filter(name => 
            name.toLowerCase().includes(formData.fullName.toLowerCase())
        )
        : allUniqueNames;

    // Calculate total credits across all people
    const totalCredits = credits.reduce((sum, credit) => sum + credit.totalAmount, 0);
    const totalPeople = peopleCredits.length;

    const handleOpenModal = () => {
        setFormData({
            fullName: '',
            productId: '',
            product: '',
            quantities: '',
            totalAmount: '',
        });
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setFormData({
            fullName: '',
            productId: '',
            product: '',
            quantities: '',
            totalAmount: '',
        });
    };

    const handleProductChange = (e) => {
        const productId = e.target.value;
        const product = getAllProduct.find((p) => p.id === parseInt(productId));
        
        if (product && formData.quantities) {
            const total = product.productPriceRetail * parseFloat(formData.quantities);
            setFormData({
                ...formData,
                productId: productId,
                product: product.productName,
                totalAmount: total.toFixed(2),
            });
        } else {
            setFormData({
                ...formData,
                productId: productId,
                product: product ? product.productName : '',
                totalAmount: '',
            });
        }
    };

    const handleQuantityChange = (e) => {
        const quantity = e.target.value;
        const product = formData.productId ? 
            getAllProduct.find((p) => p.id === parseInt(formData.productId)) : null;
        
        if (product && quantity) {
            const total = product.productPriceRetail * parseFloat(quantity);
            setFormData({
                ...formData,
                quantities: quantity,
                totalAmount: total.toFixed(2),
            });
        } else {
            setFormData({
                ...formData,
                quantities: quantity,
                totalAmount: '',
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const result = await AddCredit({
                fullName: formData.fullName,
                product: formData.product,
                quantities: parseInt(formData.quantities),
                totalAmount: parseFloat(formData.totalAmount),
            });

            if (result.success) {
                // Update product stock after credit is added
                if (formData.productId) {
                    const stockUpdateResult = await UpdateProductStockOnCredit(
                        parseInt(formData.productId),
                        parseInt(formData.quantities)
                    );
                    
                    if (!stockUpdateResult.success) {
                        console.error('Failed to update product stock:', stockUpdateResult.error);
                        setToast({ message: 'Credit added but failed to update product stock', type: 'warning' });
                    }
                }
                
                setToast({ message: 'Credit added successfully!', type: 'success' });
                GetAllCredits(setCredits);
                AllProduct(setGetAllProduct); // Refresh product list to show updated stock
                handleCloseModal();
                
            } else {
                setToast({ message: result.error || 'Failed to add credit', type: 'error' });
            }
        } catch (error) {
            console.error('Error adding credit:', error);
            setToast({ message: 'An error occurred while adding credit', type: 'error' });
        }
    };

    const handleDelete = async (id, personName) => {
        const confirmed = window.confirm('Are you sure you want to delete this credit?');
        if (!confirmed) return;

        try {
            // Get credit details before deleting to restore stock
            const creditResult = await GetCreditById(id);
            if (!creditResult.success || !creditResult.credit) {
                setToast({ message: 'Failed to get credit details', type: 'error' });
                return;
            }

            const credit = creditResult.credit;
            
            // Delete the credit
            const result = await DeleteCredit(id);
            if (result.success) {
                // Restore product stock
                const stockRestoreResult = await RestoreProductStockOnCreditDelete(
                    credit.product,
                    credit.quantities
                );
                
                if (!stockRestoreResult.success) {
                    console.error('Failed to restore product stock:', stockRestoreResult.error);
                    // Still show success for credit deletion, but warn about stock
                    setToast({ message: 'Credit deleted, but failed to restore product stock', type: 'warning' });
                }
                
                // Refresh credits to get updated data
                await GetAllCredits(setCredits);
                
                // Refresh product list to show updated stock
                AllProduct(setGetAllProduct);
                
                // Calculate new remaining balance after credit deletion
                const updatedPayments = await db.payments.where('fullName').equals(personName).toArray();
                const updatedCredits = await db.credits.where('fullName').equals(personName).toArray();
                
                const totalCredits = updatedCredits.reduce((sum, credit) => sum + credit.totalAmount, 0);
                const totalPaid = updatedPayments.reduce((sum, payment) => sum + payment.amount, 0);
                const newRemainingBalance = totalCredits - totalPaid;
                
                // If remaining balance is zero or less, delete all data for this person
                if (newRemainingBalance <= 0 && updatedCredits.length === 0) {
                    const deleteResult = await DeleteAllPersonData(personName);
                    if (deleteResult.success) {
                        setToast({ message: 'Credit deleted successfully! Product stock restored. All credits have been paid off and data has been cleared.', type: 'success' });
                        GetAllCredits(setCredits);
                        GetAllPayments(setPayments);
                    } else {
                        setToast({ message: 'Credit deleted, but failed to clear data', type: 'warning' });
                        GetAllCredits(setCredits);
                        GetAllPayments(setPayments);
                    }
                } else {
                    const stockMessage = stockRestoreResult.success ? ' Product stock restored.' : '';
                    setToast({ message: `Credit deleted successfully!${stockMessage}`, type: 'success' });
                    GetAllCredits(setCredits);
                    GetAllPayments(setPayments);
                }
            } else {
                setToast({ message: result.error || 'Failed to delete credit', type: 'error' });
            }
        } catch (error) {
            console.error('Error deleting credit:', error);
            setToast({ message: 'An error occurred while deleting credit', type: 'error' });
        }
    };

    const handleOpenPaymentModal = (personName) => {
        setSelectedPerson(personName);
        setPaymentData({ amount: '' });
        setIsPaymentModalOpen(true);
    };

    const handleClosePaymentModal = () => {
        setIsPaymentModalOpen(false);
        setSelectedPerson('');
        setPaymentData({ amount: '' });
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();

        if (!selectedPerson || !paymentData.amount || parseFloat(paymentData.amount) <= 0) {
            setToast({ message: 'Please enter a valid payment amount', type: 'error' });
            return;
        }

        const person = peopleCredits.find(p => p.fullName === selectedPerson);
        if (!person) {
            setToast({ message: 'Person not found', type: 'error' });
            return;
        }

        const paymentAmount = parseFloat(paymentData.amount);
        if (paymentAmount > person.remainingBalance) {
            setToast({ message: 'Payment amount cannot exceed remaining balance', type: 'error' });
            return;
        }

        try {
            const result = await AddPayment({
                fullName: selectedPerson,
                amount: paymentAmount,
            });

            if (result.success) {
                // Refresh payments to get updated data
                await GetAllPayments(setPayments);
                
                // Calculate new remaining balance
                const updatedPayments = await db.payments.where('fullName').equals(selectedPerson).toArray();
                const updatedCredits = await db.credits.where('fullName').equals(selectedPerson).toArray();
                
                const totalCredits = updatedCredits.reduce((sum, credit) => sum + credit.totalAmount, 0);
                const totalPaid = updatedPayments.reduce((sum, payment) => sum + payment.amount, 0);
                const newRemainingBalance = totalCredits - totalPaid;
                
                // If remaining balance is zero or less, delete all data for this person
                if (newRemainingBalance <= 0) {
                    const deleteResult = await DeleteAllPersonData(selectedPerson);
                    if (deleteResult.success) {
                        setToast({ message: 'Payment added successfully! All credits have been paid off and data has been cleared.', type: 'success' });
                        GetAllCredits(setCredits);
                        GetAllPayments(setPayments);
                    } else {
                        setToast({ message: 'Payment added, but failed to clear data', type: 'warning' });
                        GetAllCredits(setCredits);
                        GetAllPayments(setPayments);
                    }
                } else {
                    setToast({ message: 'Payment added successfully!', type: 'success' });
                    GetAllCredits(setCredits);
                    GetAllPayments(setPayments);
                }
                
                handleClosePaymentModal();
            } else {
                setToast({ message: result.error || 'Failed to add payment', type: 'error' });
            }
        } catch (error) {
            console.error('Error adding payment:', error);
            setToast({ message: 'An error occurred while adding payment', type: 'error' });
        }
    };

    const handleDeletePayment = async (id, personName) => {
        const confirmed = window.confirm('Are you sure you want to delete this payment?');
        if (!confirmed) return;

        try {
            const result = await DeletePayment(id);
            if (result.success) {
                // Refresh payments to get updated data
                await GetAllPayments(setPayments);
                
                // Calculate new remaining balance after payment deletion
                const updatedPayments = await db.payments.where('fullName').equals(personName).toArray();
                const updatedCredits = await db.credits.where('fullName').equals(personName).toArray();
                
                const totalCredits = updatedCredits.reduce((sum, credit) => sum + credit.totalAmount, 0);
                const totalPaid = updatedPayments.reduce((sum, payment) => sum + payment.amount, 0);
                const newRemainingBalance = totalCredits - totalPaid;
                
                // If remaining balance is zero or less, delete all data for this person
                if (newRemainingBalance <= 0) {
                    const deleteResult = await DeleteAllPersonData(personName);
                    if (deleteResult.success) {
                        setToast({ message: 'Payment deleted successfully! All credits have been paid off and data has been cleared.', type: 'success' });
                        GetAllCredits(setCredits);
                        GetAllPayments(setPayments);
                    } else {
                        setToast({ message: 'Payment deleted, but failed to clear data', type: 'warning' });
                        GetAllCredits(setCredits);
                        GetAllPayments(setPayments);
                    }
                } else {
                    setToast({ message: 'Payment deleted successfully!', type: 'success' });
                    GetAllCredits(setCredits);
                    GetAllPayments(setPayments);
                }
            } else {
                setToast({ message: result.error || 'Failed to delete payment', type: 'error' });
            }
        } catch (error) {
            console.error('Error deleting payment:', error);
            setToast({ message: 'An error occurred while deleting payment', type: 'error' });
        }
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };
    
    return (
        <div className='space-y-6'>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Credits</h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">Manage and track all credits</p>
                </div>
                <button onClick={handleOpenModal} className='card py-3 bg-green-400 dark:bg-green-600'>
                <Plus size={20} className="mr-2 inline" />
                    Add Credit
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="card">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Credits</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-2">
                                ₱ {totalCredits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total People Credited</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-2">
                                {totalPeople}
                            </p>
                        </div>
                        <div className="bg-purple-500 p-3 rounded-lg">
                            <Users className="text-white" size={24} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Search Filter */}
            <div className="card">
                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search by name or product..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="input-field pl-10 py-2 px-2 text-black border rounded-lg"
                        />
                    </div>
                </div>
            </div>

            {/* Credits List */}
            <div className="space-y-4">
                {peopleCredits.length === 0 ? (
                    <div className="card">
                        <p className="text-center py-8 text-gray-500 dark:text-gray-400">
                            No credits found
                        </p>
                    </div>
                ) : (
                    peopleCredits.map((person) => (
                        <div key={person.fullName} className="card">
                            <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                                <div className="flex items-center flex-col space-y-3">
                                    <div className="flex flex-col items-center gap-2">
                                        <button
                                            onClick={() => handleOpenPaymentModal(person.fullName)}
                                            className="card py-2 px-4 bg-blue-500 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-700 text-white text-sm font-medium"
                                        >
                                            <PhilippinePeso size={16} className="inline mr-1" />
                                            Add Payment
                                        </button>
                                    </div>
                                    <div className='flex items-center space-x-3'>
                                        <div className="bg-blue-500 p-2 rounded-lg">
                                            <User className="text-white" size={20} />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                                {person.fullName}
                                            </h3>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                {person.items.length} credit{person.items.length !== 1 ? 's' : ''}
                                            </p>
                                        </div>
                                    </div>
                                    
                                </div>
                                <div className="text-right space-y-1">
                                    <div>
                                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Amount</p>
                                        <p className="text-xl font-bold text-gray-900 dark:text-gray-100">
                                            ₱ {person.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </p>
                                    </div>
                                    {person.totalPaid > 0 && (
                                        <div>
                                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Paid</p>
                                            <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                                                ₱ {person.totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </p>
                                        </div>
                                    )}
                                    <div>
                                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Remaining Balance</p>
                                        <p className={`text-xl font-bold ${person.remainingBalance > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                                            ₱ {person.remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Credit Items */}
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-200 dark:border-gray-700">
                                            <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Date</th>
                                            <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Product</th>
                                            <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Quantity</th>
                                            <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Amount</th>
                                            <th className="text-right py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {person.items.map((credit) => (
                                            <tr
                                                key={credit.id}
                                                className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                            >
                                                <td className="py-2 px-4 text-gray-900 dark:text-gray-100 text-sm">
                                                    {formatDate(credit.createdDate)}
                                                </td>
                                                <td className="py-2 px-4 text-gray-900 dark:text-gray-100 font-medium text-sm">
                                                    {credit.product}
                                                </td>
                                                <td className="py-2 px-4 text-gray-600 dark:text-gray-400 text-sm">
                                                    {credit.quantities}
                                                </td>
                                                <td className="py-2 px-4 text-gray-900 dark:text-gray-100 font-semibold text-sm">
                                                    ₱ {credit.totalAmount.toFixed(2)}
                                                </td>
                                                <td className="py-2 px-4 text-right">
                                                    <button
                                                        onClick={() => handleDelete(credit.id, person.fullName)}
                                                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm font-medium"
                                                    >
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Payment History */}
                            {person.paymentItems && person.paymentItems.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Payment History</h4>
                                    <div className="overflow-x-auto">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="border-b border-gray-200 dark:border-gray-700">
                                                    <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Date</th>
                                                    <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Amount</th>
                                                    <th className="text-right py-2 px-4 font-semibold text-gray-900 dark:text-gray-100 text-sm">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {person.paymentItems.map((payment) => (
                                                    <tr
                                                        key={payment.id}
                                                        className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                                    >
                                                        <td className="py-2 px-4 text-gray-900 dark:text-gray-100 text-sm">
                                                            {formatDate(payment.createdDate)}
                                                        </td>
                                                        <td className="py-2 px-4 text-green-600 dark:text-green-400 font-semibold text-sm">
                                                            ₱ {payment.amount.toFixed(2)}
                                                        </td>
                                                        <td className="py-2 px-4 text-right">
                                                            <button
                                                                onClick={() => handleDeletePayment(payment.id, person.fullName)}
                                                                className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm font-medium"
                                                            >
                                                                Delete
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Add Credit Modal */}
            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title="Add New Credit">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Full Name *
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.fullName}
                            list="existingName"
                            onChange={(e) => setFormData({ ...formData, fullName: e.target.value.toUpperCase()})}
                            className="input-field w-full py-2 px-2 text-black border rounded-lg"
                            placeholder="Enter full name"
                        />
                        <datalist id="existingName">
                            {filteredNames.map((name, index) => (
                                <option key={index} value={name} />
                            ))}
                        </datalist>   
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Product *
                        </label>
                        <select
                            required
                            value={formData.productId}
                            onChange={handleProductChange}
                            className="input-field text-black py-2 px-2 rounded-lg w-full border"
                        >
                            <option value="">Select a product</option>
                            {getAllProduct.map((product) => (
                                <option key={product.id} value={product.id}>
                                    {product.productName}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Quantity *
                        </label>
                        <input
                            type="number"
                            required
                            min="1"
                            value={formData.quantities}
                            onChange={handleQuantityChange}
                            className="input-field text-black py-2 px-2 rounded-lg border w-full"
                            placeholder="Enter quantity"
                        />
                    </div>

                    {formData.totalAmount && (
                        <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Total Amount</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                ₱ {parseFloat(formData.totalAmount).toLocaleString(undefined, {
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
                        <button type="submit" className='card py-2 bg-green-500 dark:bg-green-500'>
                            Add Credit
                        </button>
      </div> 
                </form>
            </Modal>

            {/* Add Payment Modal */}
            <Modal isOpen={isPaymentModalOpen} onClose={handleClosePaymentModal} title="Add Partial Payment">
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Person Name
                        </label>
                        <input
                            type="text"
                            value={selectedPerson}
                            disabled
                            className="input-field w-full py-2 px-2 text-gray-500 border rounded-lg bg-gray-100 dark:bg-gray-700"
                        />
                    </div>

                    {selectedPerson && (() => {
                        const person = peopleCredits.find(p => p.fullName === selectedPerson);
                        return person ? (
                            <div className="p-4 bg-gray-100 dark:bg-gray-700 rounded-lg space-y-2">
                                <div className="flex justify-between">
                                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Credits:</p>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                        ₱ {person.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </p>
                                </div>
                                {person.totalPaid > 0 && (
                                    <div className="flex justify-between">
                                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Paid:</p>
                                        <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                                            ₱ {person.totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </p>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-gray-300 dark:border-gray-600 pt-2">
                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Remaining Balance:</p>
                                    <p className={`text-sm font-bold ${person.remainingBalance > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                                        ₱ {person.remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </p>
                                </div>
                            </div>
                        ) : null;
                    })()}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Payment Amount *
                        </label>
                        <input
                            type="number"
                            required
                            min="0.01"
                            step="0.01"
                            max={selectedPerson ? (() => {
                                const person = peopleCredits.find(p => p.fullName === selectedPerson);
                                return person ? person.remainingBalance : 0;
                            })() : 0}
                            value={paymentData.amount}
                            onChange={(e) => setPaymentData({ amount: e.target.value })}
                            className="input-field text-black py-2 px-2 rounded-lg border w-full"
                            placeholder="Enter payment amount"
                        />
                        {selectedPerson && (() => {
                            const person = peopleCredits.find(p => p.fullName === selectedPerson);
                            return person && person.remainingBalance > 0 ? (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    Maximum: ₱ {person.remainingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </p>
                            ) : null;
                        })()}
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <Button type="button" variant="secondary" onClick={handleClosePaymentModal}>
                            Cancel
                        </Button>
                        <button type="submit" className='card py-2 bg-blue-500 dark:bg-blue-500'>
                            Add Payment
                        </button>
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
    );
}

export default Credits;