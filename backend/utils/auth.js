import jwt from 'jsonwebtoken';

// Use a consistent JWT secret
export const JWT_SECRET = process.env.JWT_SECRET || 'safespaces_dev_secret_key_change_in_production';

/**
 * Middleware to verify JWT token
 */
export const verifyToken = (req, res, next) => {
    const authHeader = req.header('Authorization');
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: 'Access Denied. No token provided.' });
    }

    try {
        const verified = jwt.verify(token, JWT_SECRET);
        req.user = verified;
        next();
    } catch (error) {
        console.error('[AUTH] Token verification failed:', error.message);
        res.status(401).json({ message: 'Invalid or expired token.' });
    }
};

/**
 * Utility to generate a token
 */
export const generateToken = (user) => {
    return jwt.sign(
        { _id: user._id, email: user.email }, 
        JWT_SECRET, 
        { expiresIn: '24h' }
    );
};
