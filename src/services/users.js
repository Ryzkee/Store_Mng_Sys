import db from '../database/db'

// get all users Data
export const getAllUsers = async (setAllUsers) => {
    // await db.users.clear()
    try {
        const usersData = await db.users.toArray();
        setAllUsers(usersData);
    } catch (err) {
        console.error('Data error:', err);
    }
}