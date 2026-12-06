import { Router } from 'express';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('customer'));

router.get('/', async (req, res) => {
  const transactions = await Transaction.find({ user: req.user._id }).sort('-createdAt').limit(50).populate('booking', 'trackingNumber');
  res.json({ balance: req.user.walletBalance, transactions });
});

// Simulated top-up (no real money moves). Also idempotent.
router.post('/topup', async (req, res) => {
  const amount = Number(req.body?.amount);
  const key = req.get('Idempotency-Key');
  if (!Number.isInteger(amount) || amount < 100 || amount > 50000) return res.status(400).json({ message: 'Top up between PKR 100 and 50,000' });
  if (!key || key.length < 8) return res.status(400).json({ message: 'Idempotency-Key header is required' });

  const replay = await Transaction.findOne({ user: req.user._id, key });
  if (replay) return res.json({ transaction: replay, balance: replay.balanceAfter, replayed: true });

  const u = await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: amount } }, { new: true });
  try {
    const tx = await Transaction.create({ user: u._id, type: 'topup', amount, key, balanceAfter: u.walletBalance, reference: `TOP-${Date.now()}` });
    res.status(201).json({ transaction: tx, balance: u.walletBalance, replayed: false });
  } catch (err) {
    await User.updateOne({ _id: u._id }, { $inc: { walletBalance: -amount } });
    if (err.code === 11000) {
      const again = await Transaction.findOne({ user: u._id, key });
      return res.json({ transaction: again, balance: again.balanceAfter, replayed: true });
    }
    throw err;
  }
});

export default router;
