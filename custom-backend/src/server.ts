import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { register, login, logout } from './modules/auth/auth.controller';
import { authenticateToken, requireRole } from './middleware/auth';

// Load environment configuration
dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and parsing requests
app.use(cors());
app.use(express.json());

// Basic health check route
app.get('/health', (req, res) => {
    res.json({ status: 'OK', service: 'Muncheez Custom Backend API' });
});

// Authentication Routes
app.post('/api/auth/register', register);
app.post('/api/auth/login', login);
app.post('/api/auth/logout', authenticateToken, logout);

// Scoped Route Tests (Verifies Auth Flow and Role Protection)
app.get('/api/test/customer', authenticateToken, requireRole(['customer']), (req, res) => {
    res.json({ message: 'Welcome Customer!', user: req.user });
});

app.get('/api/test/merchant', authenticateToken, requireRole(['merchant']), (req, res) => {
    res.json({ message: 'Welcome Merchant!', user: req.user });
});

app.get('/api/test/rider', authenticateToken, requireRole(['rider']), (req, res) => {
    res.json({ message: 'Welcome Rider!', user: req.user });
});

app.get('/api/test/admin', authenticateToken, requireRole(['admin']), (req, res) => {
    res.json({ message: 'Welcome Admin!', user: req.user });
});

// Start listening
const server = app.listen(PORT, () => {
    console.log(`Muncheez Custom Backend running on port ${PORT}`);
});

export default server;
