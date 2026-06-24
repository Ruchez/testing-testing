import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_muncheez_token_key_123!';

export interface TokenPayload {
    userId: string;
    email: string;
    role: 'customer' | 'merchant' | 'rider' | 'admin';
    sessionId: string;
}

// Extend Request type to include user information
declare global {
    namespace Express {
        interface Request {
            user?: TokenPayload;
        }
    }
}

// Generate Access Token
export const generateAccessToken = (payload: Omit<TokenPayload, 'sessionId'> & { sessionId: string }): string => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });
};

// Middleware to protect routes and verify JWT
export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ error: 'Invalid or expired token' });
    }
};

// Middleware to restrict access by role
export const requireRole = (allowedRoles: ('customer' | 'merchant' | 'rider' | 'admin')[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ error: `Forbidden: requires one of the following roles: ${allowedRoles.join(', ')}` });
        }

        next();
    };
};
