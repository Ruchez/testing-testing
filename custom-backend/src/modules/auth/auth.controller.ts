import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { pool } from '../../config/db';
import { generateAccessToken } from '../../middleware/auth';

// Register User
export const register = async (req: Request, res: Response) => {
    const { phone_number, email, password, role } = req.body;

    if (!phone_number || !password || !role) {
        return res.status(400).json({ error: 'Missing phone_number, password, or role' });
    }

    if (!['customer', 'merchant', 'rider', 'admin'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);

        // Check if user already exists
        const userExists = await pool.query(
            'SELECT id FROM users WHERE phone_number = $1 OR (email = $2 AND email IS NOT NULL)',
            [phone_number, email]
        );

        if (userExists.rows.length > 0) {
            return res.status(409).json({ error: 'User with this phone number or email already exists' });
        }

        const newUser = await pool.query(
            `INSERT INTO users (phone_number, email, password_hash, role) 
             VALUES ($1, $2, $3, $4) 
             RETURNING id, phone_number, email, role, created_at`,
            [phone_number, email || null, passwordHash, role]
        );

        return res.status(201).json({
            message: 'User registered successfully',
            user: newUser.rows[0]
        });
    } catch (err: any) {
        console.error('Registration error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

// Login User with Double Login Prevention (Glovo Style)
export const login = async (req: Request, res: Response) => {
    const { phone_number, email, password, device_fingerprint } = req.body;

    if ((!phone_number && !email) || !password) {
        return res.status(400).json({ error: 'Identifier (phone/email) and password required' });
    }

    const fingerprint = device_fingerprint || 'unknown-device';

    try {
        // Find user
        const query = phone_number 
            ? 'SELECT * FROM users WHERE phone_number = $1 AND is_active = true'
            : 'SELECT * FROM users WHERE email = $1 AND is_active = true';
        
        const identifier = phone_number || email;
        const result = await pool.query(query, [identifier]);

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Glovo Style: Revoke previous active sessions for this user in the database
        await pool.query(
            'UPDATE user_sessions SET is_revoked = true WHERE user_id = $1 AND is_revoked = false',
            [user.id]
        );

        // Create new session
        const sessionId = crypto.randomUUID();
        const refreshToken = crypto.randomBytes(40).toString('hex');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiry

        await pool.query(
            `INSERT INTO user_sessions (id, user_id, device_fingerprint, refresh_token, expires_at) 
             VALUES ($1, $2, $3, $4, $5)`,
            [sessionId, user.id, fingerprint, refreshToken, expiresAt]
        );

        // Generate Access Token
        const accessToken = generateAccessToken({
            userId: user.id,
            email: user.email,
            role: user.role,
            sessionId
        });

        // Set secure HTTP-only refresh token cookie
        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            expires: expiresAt
        });

        return res.json({
            message: 'Login successful',
            token: accessToken,
            user: {
                id: user.id,
                phone_number: user.phone_number,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

// Logout User
export const logout = async (req: Request, res: Response) => {
    if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        // Revoke current session
        await pool.query(
            'UPDATE user_sessions SET is_revoked = true WHERE id = $1',
            [req.user.sessionId]
        );

        res.clearCookie('refreshToken');
        return res.json({ message: 'Logged out successfully' });
    } catch (err) {
        console.error('Logout error:', err);
        return res.status(500).json({ error: 'Internal server error' });
    }
};
