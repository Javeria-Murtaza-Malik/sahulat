import { Router } from 'express';
import Notification from '../models/Notification.js';
import { requireAuth, validId } from '../middleware/auth.js';

const router = Router();
router.param('id', validId);
router.use(requireAuth);

router.get('/', async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort('-createdAt').limit(50),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ items, unread });
});

router.patch('/read-all', async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ unread: 0 });
});

// Ownership is part of the query: you can only mark your own notifications.
router.patch('/:id/read', async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true });
  if (!n) return res.status(404).json({ message: 'Notification not found' });
  res.json({ notification: n, unread: await Notification.countDocuments({ user: req.user._id, read: false }) });
});

export default router;
