import db from '../database/db';

export const addProduct = async (formData) => {
    try {
    const existingProduct = await db.products.
                                        filter(p => 
                                            p.productName === formData.name &&
                                            p.productBarcode === formData.barcode).
                                        first();

        if (existingProduct) {
        throw new Error('Product already exists');
        }

    const now = new Date().toISOString();

    await db.products.add({
        productName: formData.name, 
        productBarcode: formData.barcode, 
        investmentPrice: formData.investment, 
        productPriceRetail: formData.priceRetail, 
        productPriceWholesale: formData.priceWholeSale, 
        productStock: formData.stock, 
        userId: formData.userId, 
        updatedDate: now, 
        createdDate: now,
    });
    
    console.log('Add product successfully');
    return { success: true };
    } catch (err) {
        //console.error('Add Product error:', err);
        return { 
            success: false, 
            error: err.message || 'Failed to Add Product' 
        };
    }
}

export const AllProduct = async (setGetAllProduct) => {
    //await db.products.clear();
    try {
        const allData = await db.products.toArray();
        setGetAllProduct(allData);
    } catch (error) {
        console.log("Data Error", error);
    }
}

export const UpdateProduct = async (formData) => {
    try {
        const now = new Date().toISOString();

        const updatedCount = await db.products.update(formData.id, {
            productName: formData.name,
            productBarcode: formData.barcode,
            investmentPrice: formData.investment,
            productPriceRetail: formData.priceRetail,
            productPriceWholesale: formData.priceWholeSale,
            productStock: formData.stock,
            userId: formData.userId,
            updatedDate: now,
        });

        if (!updatedCount) {
            throw new Error('Product not found');
        }

        console.log('Update product successfully');
        return { success: true };
    } catch (error) {
        return {
            success: false,
            error: error.message || 'Failed to Update Product'
        };
    }
}
