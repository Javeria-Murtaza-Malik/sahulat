import { Router } from 'express';
import Booking from '../models/Booking.js';
import Provider from '../models/Provider.js';
import Transaction from '../models/Transaction.js';
import { requireAuth, requireRole, validId } from '../middleware/auth.js';
import { notify } from '../utils/notify.js';
import { emitToUser } from '../utils/socket.js';

const router = Router();
router.param('id', validId);
router.use(requireAuth, requireRole('admin'));

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/stats', async (_req, res) => {
  const group = (field) => Booking.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 } }]);
  const [byStatus, byCategory, byArea, money, total, pendingProviders] = await Promise.all([
    group('status'), group('category'), group('area'),
    Transaction.aggregate([{ $match: { type: { $in: ['payment', 'refund'] } } }, { $group: { _id: '$type', total: { $sum: '$amount' } } }]),
    Booking.countDocuments(),
    Provider.countDocuments({ status: 'pending' }),
  ]);
  const paid = money.find((m) => m._id === 'payment')?.total || 0;
  const refunded = money.find((m) => m._id === 'refund')?.total || 0;
  res.json({ total, byStatus, byCategory, byArea, pendingProviders, revenue: { gross: paid, refunded, net: paid - refunded, simulated: true } });
});

router.get('/bookings', async (req, res) => {
  const { status, category, area, q, from, to } = req.query;
  const filter = {};
  if (status) filter.status = String(status);
  if (category) filter.category = String(category);
  if (area) filter.area = String(area);
  if (q) filter.$or = [{ trackingNumber: new RegExp(esc(q), 'i') }, { serviceName: new RegExp(esc(q), 'i') }, { address: new RegExp(esc(q), 'i') }];
  if (from || to) filter.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
  const page = Math.max(1, Number(req.query.page) || 1);
  const [items, count] = await Promise.all([
    Booking.find(filter).sort('-createdAt').skip((page - 1) * 20).limit(20).populate('customer provider', 'name'),
    Booking.countDocuments(filter),
  ]);
  res.json({ items, count, page, pages: Math.ceil(count / 20) });
});

router.get('/providers', async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  res.json(await Provider.find(filter).sort('-updatedAt').populate('user', 'name email phone'));
});

// verify or reject
router.patch('/providers/:id', async (req, res) => {
  const { action, note } = req.body || {};
  if (!['verify', 'reject'].includes(action)) return res.status(400).json({ message: 'Action must be verify or reject' });
  if (action === 'reject' && !note?.trim()) return res.status(400).json({ message: 'Give a reason when rejecting' });
  const profile = await Provider.findByIdAndUpdate(
    req.params.id,
    { status: action === 'verify' ? 'verified' : 'rejected', reviewNote: note, reviewedBy: req.user._id, reviewedAt: new Date() },
    { new: true }
  ).populate('user', 'name email');
  if (!profile) return res.status(404).json({ message: 'Provider not found' });
  await notify(profile.user._id, {
    type: 'provider_review',
    title: action === 'verify' ? 'You are verified' : 'Application rejected',
    body: action === 'verify' ? 'You can now accept jobs. Reconnect to start receiving alerts.' : note,
  });
  emitToUser(profile.user._id, 'provider:status', { status: profile.status });
  res.json(profile);
});

export default router;
