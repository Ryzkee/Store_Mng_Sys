import db from '../database/db';

// add new users
export const register = async (formData) => {
    try {
        // Check if user with this email already exists
        const existingUser = await db.users.where('email').equals(formData.email).first();
        
        if (existingUser) {
            throw new Error('User with this email already exists');
        }

        const now = new Date().toISOString();
        
        await db.users.add({
            fullName: formData.name,
            email: formData.email,
            password: formData.password,
            createdDate: now,
            updatedDate: now
        });
        
        console.log('User registered successfully');
        return { success: true };
    } catch (err) {
        console.error('Registration error:', err);
        return { 
            success: false, 
            error: err.message || 'Failed to register user' 
        };
    }
};