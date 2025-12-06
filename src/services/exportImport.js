import db from '../database/db';

// Export Products to CSV
export const ExportProducts = async () => {
    try {
        const products = await db.products.toArray();
        
        if (products.length === 0) {
            return { 
                success: false, 
                error: 'No products to export' 
            };
        }

        // CSV Headers
        const headers = [
            'ID',
            'Product Name',
            'Barcode',
            'Investment Price',
            'Retail Price',
            'Wholesale Price',
            'Stock',
            'User ID',
            'Created Date',
            'Updated Date'
        ];

        // CSV Rows
        const rows = products.map(product => [
            product.id || '',
            product.productName || '',
            product.productBarcode || '',
            product.investmentPrice || '',
            product.productPriceRetail || '',
            product.productPriceWholesale || '',
            product.productStock || '',
            product.userId || '',
            product.createdDate || '',
            product.updatedDate || ''
        ]);

        // Combine headers and rows
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        // Create blob and download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `Products_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        return { success: true };
    } catch (error) {
        console.error('Export Products error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to export products' 
        };
    }
}

// Import Products from CSV
export const ImportProducts = async (file) => {
    try {
        const text = await file.text();
        const lines = text.split('\n').filter(line => line.trim());
        
        if (lines.length < 2) {
            return { 
                success: false, 
                error: 'CSV file is empty or invalid' 
            };
        }

        // Parse CSV (handle quoted values)
        const parseCSVLine = (line) => {
            const result = [];
            let current = '';
            let inQuotes = false;
            
            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                
                if (char === '"') {
                    if (inQuotes && line[i + 1] === '"') {
                        current += '"';
                        i++; // Skip next quote
                    } else {
                        inQuotes = !inQuotes;
                    }
                } else if (char === ',' && !inQuotes) {
                    result.push(current.trim());
                    current = '';
                } else {
                    current += char;
                }
            }
            result.push(current.trim());
            return result;
        };

        const headers = parseCSVLine(lines[0]);
        const dataRows = lines.slice(1).map(parseCSVLine);

        // Map headers to product fields
        const headerMap = {
            'ID': 'id',
            'Product Name': 'productName',
            'Barcode': 'productBarcode',
            'Investment Price': 'investmentPrice',
            'Retail Price': 'productPriceRetail',
            'Wholesale Price': 'productPriceWholesale',
            'Stock': 'productStock',
            'User ID': 'userId',
            'Created Date': 'createdDate',
            'Updated Date': 'updatedDate'
        };

        const now = new Date().toISOString();
        const productsToAdd = [];
        let skipped = 0;

        for (const row of dataRows) {
            if (row.length !== headers.length) continue;

            const product = {};
            headers.forEach((header, index) => {
                const field = headerMap[header];
                if (field) {
                    const value = row[index];
                    if (field === 'id') {
                        // Skip ID on import, let database generate it
                        return;
                    } else if (['investmentPrice', 'productPriceRetail', 'productPriceWholesale', 'productStock', 'userId'].includes(field)) {
                        product[field] = value ? parseFloat(value) || 0 : 0;
                    } else {
                        product[field] = value || '';
                    }
                }
            });

            // Set dates if not provided
            if (!product.createdDate) product.createdDate = now;
            if (!product.updatedDate) product.updatedDate = now;

            // Check if product already exists
            const exists = await db.products
                .filter(p => 
                    p.productName === product.productName && 
                    p.productBarcode === product.productBarcode
                )
                .first();

            if (!exists) {
                productsToAdd.push(product);
            } else {
                skipped++;
            }
        }

        if (productsToAdd.length > 0) {
            await db.products.bulkAdd(productsToAdd);
        }

        return { 
            success: true, 
            imported: productsToAdd.length,
            skipped 
        };
    } catch (error) {
        console.error('Import Products error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to import products' 
        };
    }
}

// Export Credits to CSV
export const ExportCredits = async () => {
    try {
        const credits = await db.credits.toArray();
        
        if (credits.length === 0) {
            return { 
                success: false, 
                error: 'No credits to export' 
            };
        }

        // CSV Headers
        const headers = [
            'ID',
            'Full Name',
            'Product',
            'Quantities',
            'Total Amount',
            'Created Date'
        ];

        // CSV Rows
        const rows = credits.map(credit => [
            credit.id || '',
            credit.fullName || '',
            credit.product || '',
            credit.quantities || '',
            credit.totalAmount || '',
            credit.createdDate || ''
        ]);

        // Combine headers and rows
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        // Create blob and download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `Credits_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        return { success: true };
    } catch (error) {
        console.error('Export Credits error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to export credits' 
        };
    }
}

// Import Credits from CSV
export const ImportCredits = async (file) => {
    try {
        const text = await file.text();
        const lines = text.split('\n').filter(line => line.trim());
        
        if (lines.length < 2) {
            return { 
                success: false, 
                error: 'CSV file is empty or invalid' 
            };
        }

        // Parse CSV (handle quoted values)
        const parseCSVLine = (line) => {
            const result = [];
            let current = '';
            let inQuotes = false;
            
            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                
                if (char === '"') {
                    if (inQuotes && line[i + 1] === '"') {
                        current += '"';
                        i++; // Skip next quote
                    } else {
                        inQuotes = !inQuotes;
                    }
                } else if (char === ',' && !inQuotes) {
                    result.push(current.trim());
                    current = '';
                } else {
                    current += char;
                }
            }
            result.push(current.trim());
            return result;
        };

        const headers = parseCSVLine(lines[0]);
        const dataRows = lines.slice(1).map(parseCSVLine);

        // Map headers to credit fields
        const headerMap = {
            'ID': 'id',
            'Full Name': 'fullName',
            'Product': 'product',
            'Quantities': 'quantities',
            'Total Amount': 'totalAmount',
            'Created Date': 'createdDate'
        };

        const now = new Date().toISOString();
        const creditsToAdd = [];
        let skipped = 0;

        for (const row of dataRows) {
            if (row.length !== headers.length) continue;

            const credit = {};
            headers.forEach((header, index) => {
                const field = headerMap[header];
                if (field) {
                    const value = row[index];
                    if (field === 'id') {
                        // Skip ID on import, let database generate it
                        return;
                    } else if (['quantities', 'totalAmount'].includes(field)) {
                        credit[field] = value ? parseFloat(value) || 0 : 0;
                    } else {
                        credit[field] = value || '';
                    }
                }
            });

            // Set date if not provided
            if (!credit.createdDate) credit.createdDate = now;

            // Validate required fields
            if (!credit.fullName || !credit.product) {
                skipped++;
                continue;
            }

            creditsToAdd.push(credit);
        }

        if (creditsToAdd.length > 0) {
            await db.credits.bulkAdd(creditsToAdd);
        }

        return { 
            success: true, 
            imported: creditsToAdd.length,
            skipped 
        };
    } catch (error) {
        console.error('Import Credits error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to import credits' 
        };
    }
}

// Export Previous Year Income Data to CSV
export const ExportPreviousYearIncome = async () => {
    try {
        const currentYear = new Date().getFullYear();
        const previousYear = currentYear - 1;
        
        // Get all income records
        const allIncome = await db.income.toArray();
        
        // Filter income records from previous year
        const previousYearIncome = allIncome.filter(record => {
            if (!record.date) return false;
            try {
                const recordDate = new Date(record.date);
                if (isNaN(recordDate.getTime())) return false;
                return recordDate.getFullYear() === previousYear;
            } catch (error) {
                console.error('Error parsing income date:', record.date, error);
                return false;
            }
        });
        
        if (previousYearIncome.length === 0) {
            return { 
                success: false, 
                error: `No income data found for year ${previousYear}` 
            };
        }

        // CSV Headers
        const headers = [
            'ID',
            'Date',
            'Total Amount'
        ];

        // CSV Rows
        const rows = previousYearIncome.map(income => [
            income.id || '',
            income.date || '',
            income.totalAmount || ''
        ]);

        // Combine headers and rows
        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        ].join('\n');

        // Create blob and download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', `Income_${previousYear}.csv`);
        link.style.visibility = 'hidden';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        return { 
            success: true,
            count: previousYearIncome.length,
            year: previousYear
        };
    } catch (error) {
        console.error('Export Previous Year Income error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to export previous year income' 
        };
    }
}

// Delete Previous Year Income Data
export const DeletePreviousYearIncome = async () => {
    try {
        const currentYear = new Date().getFullYear();
        const previousYear = currentYear - 1;
        
        // Get all income records
        const allIncome = await db.income.toArray();
        
        // Filter income records from previous year
        const previousYearIncome = allIncome.filter(record => {
            if (!record.date) return false;
            try {
                const recordDate = new Date(record.date);
                if (isNaN(recordDate.getTime())) return false;
                return recordDate.getFullYear() === previousYear;
            } catch (error) {
                console.error('Error parsing income date:', record.date, error);
                return false;
            }
        });
        
        if (previousYearIncome.length === 0) {
            return { 
                success: false, 
                error: `No income data found for year ${previousYear} to delete` 
            };
        }

        // Get IDs to delete
        const idsToDelete = previousYearIncome.map(record => record.id);
        
        // Delete records
        await db.income.bulkDelete(idsToDelete);

        return { 
            success: true,
            deleted: idsToDelete.length,
            year: previousYear
        };
    } catch (error) {
        console.error('Delete Previous Year Income error:', error);
        return { 
            success: false, 
            error: error.message || 'Failed to delete previous year income' 
        };
    }
}

