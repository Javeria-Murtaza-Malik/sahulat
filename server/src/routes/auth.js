import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../utils/token.js';
import { requireAuth, rateLimit } from '../middleware/auth.js';

const router = Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, walletBalance: u.walletBalance });

router.post('/register', rateLimit(10, 60_000), async (req, res) => {
  const { name, email, password, phone, role, inviteCode } = req.body || {};
  if (!name?.trim() || !EMAIL.test(email || '')) return res.status(400).json({ message: 'Name and a valid email are required' });
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  if (!['customer', 'provider', 'admin'].includes(role)) return res.status(400).json({ message: 'Choose a valid role' });

  // Admin sign-up is only possible with the invite code from the server environment.
  if (role === 'admin') {
    if (!process.env.ADMIN_INVITE_CODE || !inviteCode || !safeEqual(inviteCode, process.env.ADMIN_INVITE_CODE))
      return res.status(403).json({ message: 'Invalid admin invite code' });
  }
  if (await User.exists({ email: email.toLowerCase() })) return res.status(409).json({ message: 'This email is already registered' });

  const user = await User.create({
    name, email, phone, role,
    passwordHash: await bcrypt.hash(password, 12),
    walletBalance: 0,
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', rateLimit(10, 60_000), async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || '').toLowerCase() }).select('+passwordHash');
  // Same message for unknown email and wrong password.
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash)))
    return res.status(401).json({ message: 'Email or password is incorrect' });
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
