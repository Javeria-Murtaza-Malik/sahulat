import mongoose from 'mongoose';
import User from '../models/User.js';
import { verifyToken } from '../utils/token.js';

export async function requireAuth(req, res, next) {
  const header = req.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Login required' });
  try {
    const { id } = verifyToken(token);
    const user = await User.findById(id);
    if (!user) return res.status(401).json({ message: 'Account no longer exists' });
    req.user = user; // role always comes from the database, never from the client
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, please log in again' });
  }
}

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'You do not have access to this action' });

// Use with router.param('id', validId) so malformed ids return 400 instead of a 500.
export const validId = (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : res.status(400).json({ message: 'Invalid id' });

// Ownership: customer owns it, assigned provider owns it, admin sees all.
export const canAccessBooking = (user, booking) =>
  user.role === 'admin' ||
  String(booking.customer?._id || booking.customer) === String(user._id) ||
  (booking.provider && String(booking.provider?._id || booking.provider) === String(user._id));

const hits = new Map();
export const rateLimit = (max, windowMs) => (req, res, next) => {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const rec = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (rec.length >= max) return res.status(429).json({ message: 'Too many attempts, try again shortly' });
  rec.push(now);
  hits.set(key, rec);
  next();
};
