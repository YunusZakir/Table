import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';
import { getDb } from '../lib/db.js';

const router = express.Router();

router.post('/signup', async (req, res) => {
  try {
    let { email, password } = req.body || {};
    email = String(email || '').trim();
    password = String(password || '');
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const db = getDb();
    const exists = db.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) return res.status(409).json({ error: 'Email already registered' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = { id: nanoid(), email, passwordHash, createdAt: new Date().toISOString() };
    db.data.users.push(user);
    await db.write();
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    let { email, password } = req.body || {};
    email = String(email || '').trim();
    password = String(password || '');
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const db = getDb();
    const user = db.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

router.get('/me', (req, res) => {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing token' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    const db = getDb();
    const user = db.data.users.find(u => u.id === payload.sub);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: { id: user.id, email: user.email } });
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
});
export default router;
