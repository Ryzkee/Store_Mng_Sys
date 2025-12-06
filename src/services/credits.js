import db from '../database/db';

// Add credit
export const AddCredit = async (creditData) => {
    try {
        const now = new Date().toISOString();
        
        await db.credits.add({
            fullName: creditData.fullName,
            product: creditData.product,
            quantities: creditData.quantities,
            totalAmount: creditData.totalAmount,
            createdDate: now,
        });
        
        console.log('Credit added successfully');
        return { success: true };
    } catch (error) {
        console.error('Add Credit error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to add credit' 
        };
    }
}

// Get all credits
export const GetAllCredits = async (setAllCredits) => {
    try {
        const allData = await db.credits.toArray();
        setAllCredits(allData);
    } catch (error) {
        console.log("Data Error", error);
    }
}

// Get credit by ID before deleting
export const GetCreditById = async (id) => {
    try {
        const credit = await db.credits.get(id);
        return { success: true, credit };
    } catch (error) {
        console.error('Get Credit error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to get credit' 
        };
    }
}

// Delete credit
export const DeleteCredit = async (id) => {
    try {
        await db.credits.delete(id);
        console.log('Credit deleted successfully');
        return { success: true };
    } catch (error) {
        console.error('Delete Credit error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to delete credit' 
        };
    }
}

// Restore product stock when credit is deleted
export const RestoreProductStockOnCreditDelete = async (productName, quantity) => {
    try {
        if (!productName || !quantity) {
            return { 
                success: false, 
                error: 'Product name and quantity are required' 
            };
        }

        // Find product by name
        const product = await db.products.where('productName').equals(productName).first();
        
        if (!product) {
            return { 
                success: false, 
                error: 'Product not found' 
            };
        }

        const now = new Date();

        // Restore stock by adding back the quantity
        await db.products.where('id').equals(product.id).modify(prod => {
            prod.productStock += quantity;
            prod.updatedDate = now;
        });

        console.log(`Product stock restored for ${productName}`);
        return { success: true };
    } catch (error) {
        console.error('Restore Product Stock On Credit Delete error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to restore product stock' 
        };
    }
}

// Add payment
export const AddPayment = async (paymentData) => {
    try {
        const now = new Date().toISOString();
        
        await db.payments.add({
            fullName: paymentData.fullName,
            amount: paymentData.amount,
            createdDate: now,
        });
        
        console.log('Payment added successfully');
        return { success: true };
    } catch (error) {
        console.error('Add Payment error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to add payment' 
        };
    }
}

// Get all payments
export const GetAllPayments = async (setAllPayments) => {
    try {
        const allData = await db.payments.toArray();
        setAllPayments(allData);
    } catch (error) {
        console.log("Data Error", error);
    }
}

// Delete payment
export const DeletePayment = async (id) => {
    try {
        await db.payments.delete(id);
        console.log('Payment deleted successfully');
        return { success: true };
    } catch (error) {
        console.error('Delete Payment error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to delete payment' 
        };
    }
}

// Delete all credits and payments for a person
export const DeleteAllPersonData = async (fullName) => {
    try {
        // Delete all credits for this person
        await db.credits.where('fullName').equals(fullName).delete();
        
        // Delete all payments for this person
        await db.payments.where('fullName').equals(fullName).delete();
        
        console.log(`All data deleted for ${fullName}`);
        return { success: true };
    } catch (error) {
        console.error('Delete All Person Data error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to delete person data' 
        };
    }
}

// Update product stock when credit is added
export const UpdateProductStockOnCredit = async (productId, quantity) => {
    try {
        if (!productId || !quantity) {
            return { 
                success: false, 
                error: 'Product ID and quantity are required' 
            };
        }

        const now = new Date();

        await db.products.where('id').equals(productId).modify(prod => {
            prod.productStock -= quantity;
            prod.updatedDate = now;
        });

        console.log(`Product stock updated for product ID ${productId}`);
        return { success: true };
    } catch (error) {
        console.error('Update Product Stock On Credit error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to update product stock' 
        };
    }
}

