import Dexie from 'dexie';

const db = new Dexie('StoreDatabase');

db.version(1).stores({
    products: '++id, productName, productBarcode, investmentPrice, productPriceRetail, productPriceWholesale, productStock, userId, updatedDate, createdDate',
    sales: '++id, userId, productId, productName, quantity, totalAmount, paymentMethod, updatedDate, createdDate',
    users: '++id, fullName, email, password, updatedDate, createdDate',
    income: '++id, date, totalAmount',
    credits: '++id, fullName, product,quantities, totalAmount, createdDate',
    payments: '++id, fullName, amount, createdDate'
});

export default db;