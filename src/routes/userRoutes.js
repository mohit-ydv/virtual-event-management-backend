const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const userJsonPath = path.join(__dirname, '../data/user.json');

function readUsers() {
    try {
        const data = fs.readFileSync(userJsonPath, 'utf8');
        return data ? JSON.parse(data) : [];
    } catch (err) {
        return [];
    }
}

function writeUsers(users) {
    fs.writeFileSync(userJsonPath, JSON.stringify(users, null, 2));
}

// Register route
router.post('/register', async (req, res) => {
    const { username, password, role } = req.body;
    if (!username || !password || !role || !['organizer', 'attendee'].includes(role)) {
        return res.status(400).json({ message: 'Username, password, and valid role required.' });
    }
    const users = readUsers();
    const existingUser = users.find(u => u.username === username);
    if (existingUser) {
        return res.status(409).json({ message: 'User already exists.' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    users.push({ username, password: hashedPassword, role });
    writeUsers(users);
    res.status(201).json({ message: 'User registered successfully.' });
});

// Login route
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const users = readUsers();
    const user = users.find(u => u.username === username);
    if (!user) {
        return res.status(401).json({ message: 'Invalid credentials.' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
        return res.status(401).json({ message: 'Invalid credentials.' });
    }
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    res.json({ token, role: user.role });
});

// Get user profile
router.get('/profile', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: 'No token provided.' });
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const users = readUsers();
        const user = users.find(u => u.username === decoded.username);
        if (!user) return res.status(404).json({ message: 'Profile not found.' });
        res.json({ username: user.username, role: user.role });
    } catch {
        res.status(401).json({ message: 'Invalid token.' });
    }
});

module.exports = router;
