import db from '../database/db'

export const loginUser = async (formData) => {
    try {
        // Find user by email
        const user = await db.users.where('email').equals(formData.email).first();
        
        if (!user) {
            return { 
                success: false, 
                error: 'No account found with this email address' 
            };
        }
        
        // Check if password matches
        if (user.password !== formData.password) {
            return { 
                success: false, 
                error: 'Incorrect password. Please try again.' 
            };
        }
        
        // Login successful
        return { 
            success: true, 
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email
            }
        };
    } catch (err) {
        console.error('Login error:', err);
        return { 
            success: false, 
            error: err.message || 'An error occurred during login. Please try again.' 
        };
    }
}