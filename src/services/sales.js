import db from "../database/db";

export const AddSales = async (salesArray) => {
    try {
        if (!salesArray || salesArray.length === 0) {
            return { 
                success: false, 
                error: 'No sales to add' 
            };
        }

        const now = new Date().toISOString();
        
        // Transform sales data to match database schema
        const salesToAdd = salesArray.map(sale => ({
            userId: sale.userId,
            productId: sale.productId,
            productName: sale.product,
            quantity: sale.quantity,
            totalAmount: sale.total,
            paymentMethod: sale.paymentMethod,
            createdDate: sale.date || now,
            updatedDate: now,
        }));

        // Add all sales to the database
        await db.sales.bulkAdd(salesToAdd);
        
        console.log('Sales added successfully');
        return { success: true };
    } catch (error) {
        console.error('Add Sales error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to add sales' 
        };
    }
}

// get all sales
export const GetAllSales = async (setAllSales) => {
    try {
        const allData = await db.sales.toArray();
        setAllSales(allData);
    } catch (error) {
        console.log("Data Error", error);
    }
}

export const UpdateQtyProduct = async (salesArray) => {
    try {
        if (!salesArray || salesArray.length === 0) {
            return { 
                success: false, 
                error: 'No sales to add' 
            };
        }

        const now = new Date();

        for(const sale of salesArray) {
           await db.products.where('id').equals(sale.productId).modify(prod => {
            prod.productStock -= sale.quantity;
            prod.updatedDate = now;
           })
        }
    } catch (error) {
        console.log("Update error:", error)
    }
}

// clear all data
export const ClearAllSalesData = async () => {
    try {
        await db.sales.clear();
        setToast("Cleared Data!");
    } catch (error) {
        console.log("Clear Error:", error);
    }
}