import { Router } from 'express';
import Booking from '../models/Booking.js';
import Counter from '../models/Counter.js';
import Service from '../models/Service.js';
import Provider from '../models/Provider.js';
import StatusHistory from '../models/StatusHistory.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { requireAuth, requireRole, validId, canAccessBooking } from '../middleware/auth.js';
import { notify } from '../utils/notify.js';
import { emitToUser, getIO } from '../utils/socket.js';

const router = Router();
router.param('id', validId);
router.use(requireAuth);

const NEXT = { Requested: 'Accepted', Accepted: 'On the way', 'On the way': 'In Progress', 'In Progress': 'Completed' };
const populate = [
  { path: 'customer', select: 'name phone' },
  { path: 'provider', select: 'name phone' },
];

async function nextTrackingNumber() {
  const year = new Date().getFullYear();
  const c = await Counter.findOneAndUpdate({ _id: `booking-${year}` }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `SH-${year}-${String(c.seq).padStart(4, '0')}`;
}

async function withDetails(booking) {
  const b = booking.toObject ? booking.toObject() : booking;
  b.history = await StatusHistory.find({ booking: b._id }).sort('createdAt').populate('changedBy', 'name').lean();
  if (b.provider) {
    const profile = await Provider.findOne({ user: b.provider._id || b.provider });
    b.providerVerified = profile?.status === 'verified'; // verified badge for the customer
  }
  return b;
}

const pushStatus = (b) => {
  const payload = { bookingId: b._id, trackingNumber: b.trackingNumber, status: b.status, updatedAt: b.updatedAt };
  emitToUser(b.customer._id || b.customer, 'booking:status', payload);
  if (b.provider) emitToUser(b.provider._id || b.provider, 'booking:status', payload);
  getIO()?.to('admins').emit('booking:status', payload);
};

// Atomic transition: only succeeds if the booking is still in the expected state.
async function transition(filter, to, actor, note, extra = {}) {
  const updated = await Booking.findOneAndUpdate(filter, { $set: { status: to, ...extra } }, { new: true }).populate(populate);
  if (!updated) return null;
  await StatusHistory.create({ booking: updated._id, status: to, changedBy: actor._id, changedByRole: actor.role, note });
  pushStatus(updated);
  return updated;
}

async function refundIfPaid(booking) {
  if (!booking.paid) return;
  const pay = await Transaction.findOne({ booking: booking._id, type: 'payment' });
  if (!pay) return;
  const u = await User.findByIdAndUpdate(booking.customer._id || booking.customer, { $inc: { walletBalance: pay.amount } }, { new: true });
  try {
    await Transaction.create({ user: u._id, type: 'refund', amount: pay.amount, booking: booking._id, balanceAfter: u.walletBalance, reference: `RF-${booking.trackingNumber}` });
  } catch { /* refund record is best effort; balance already restored */ }
  await Booking.updateOne({ _id: booking._id }, { paid: false });
}

// ---- Create (customer) ----
router.post('/', requireRole('customer'), async (req, res) => {
  const { serviceId, area, address, scheduledAt, notes } = req.body || {};
  const service = await Service.findOne({ _id: serviceId, active: true });
  if (!service) return res.status(400).json({ message: 'Choose a valid service' });
  if (!area?.trim() || !address?.trim()) return res.status(400).json({ message: 'Area and address are required' });
  const when = new Date(scheduledAt);
  if (isNaN(when) || when < new Date()) return res.status(400).json({ message: 'Pick a date and time in the future' });

  const booking = await Booking.create({
    trackingNumber: await nextTrackingNumber(),
    customer: req.user._id, service: service._id, serviceName: service.name, category: service.category,
    area: area.trim(), address: address.trim(), scheduledAt: when, notes, price: service.basePrice,
  });
  await StatusHistory.create({ booking: booking._id, status: 'Requested', changedBy: req.user._id, changedByRole: 'customer', note: 'Booking created' });

  // New-job alerts for verified providers in this category (and area, when they listed areas).
  const profiles = await Provider.find({ status: 'verified', category: service.category });
  for (const p of profiles) {
    if (p.areas?.length && !p.areas.some((a) => a.toLowerCase() === booking.area.toLowerCase())) continue;
    await notify(p.user, { type: 'new_job', title: 'New job nearby', body: `${service.name} in ${booking.area} (${booking.trackingNumber})`, booking: booking._id });
    emitToUser(p.user, 'job:new', { bookingId: booking._id, trackingNumber: booking.trackingNumber, serviceName: service.name, area: booking.area });
  }
  res.status(201).json(await withDetails(await booking.populate(populate)));
});

// ---- List ----
router.get('/', async (req, res) => {
  let filter;
  if (req.user.role === 'customer') filter = { customer: req.user._id };
  else if (req.user.role === 'provider') {
    if (req.query.scope === 'open') {
      const profile = await Provider.findOne({ user: req.user._id, status: 'verified' });
      if (!profile) return res.json([]);
      filter = { status: 'Requested', provider: null, category: profile.category };
      if (profile.areas?.length) filter.area = { $in: profile.areas.map((a) => new RegExp(`^${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')) };
    } else filter = { provider: req.user._id };
  } else return res.status(403).json({ message: 'Admins use /api/admin/bookings' });
  res.json(await Booking.find(filter).sort('-createdAt').limit(100).populate(populate));
});

// ---- Detail ----
router.get('/:id', async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(populate);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  // A provider can preview an open job they could accept; otherwise ownership applies.
  let allowed = canAccessBooking(req.user, booking);
  if (!allowed && req.user.role === 'provider' && booking.status === 'Requested') {
    allowed = Boolean(await Provider.exists({ user: req.user._id, status: 'verified', category: booking.category }));
  }
  if (!allowed) return res.status(403).json({ message: 'This booking is not yours' });
  res.json(await withDetails(booking));
});

// ---- Status change ----
router.patch('/:id/status', async (req, res) => {
  const { status: to, note } = req.body || {};
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found' });
  const { user } = req;
  const from = booking.status;
  if (['Completed', 'Cancelled'].includes(from)) return res.status(409).json({ message: `This booking is already ${from.toLowerCase()}` });

  let updated = null;

  if (to === 'Cancelled') {
    const isOwner = user.role === 'customer' && String(booking.customer) === String(user._id);
    const isProvider = user.role === 'provider' && String(booking.provider) === String(user._id);
    if (!(isOwner || isProvider || user.role === 'admin')) return res.status(403).json({ message: 'You cannot cancel this booking' });
    if (!['Requested', 'Accepted', 'On the way'].includes(from) && user.role !== 'admin')
      return res.status(409).json({ message: 'Work has started, contact support to cancel' });
    updated = await transition({ _id: booking._id, status: from }, 'Cancelled', user, note || `Cancelled by ${user.role}`);
    if (updated) {
      await refundIfPaid(booking);
      const other = isOwner ? booking.provider : booking.customer;
      if (other) await notify(other, { type: 'booking_cancelled', title: 'Booking cancelled', body: booking.trackingNumber, booking: booking._id });
    }
  } else {
    if (user.role !== 'provider') return res.status(403).json({ message: 'Only the provider can move a booking forward' });
    if (NEXT[from] !== to) return res.status(400).json({ message: `Cannot go from ${from} to ${to}` });

    if (from === 'Requested') {
      // First verified provider in the right category wins (atomic claim).
      const profile = await Provider.findOne({ user: user._id, status: 'verified', category: booking.category });
      if (!profile) return res.status(403).json({ message: 'Only verified providers in this category can accept' });
      updated = await transition({ _id: booking._id, status: 'Requested', provider: null }, 'Accepted', user, note, { provider: user._id });
      if (!updated) return res.status(409).json({ message: 'Another provider already took this job' });
    } else {
      if (String(booking.provider) !== String(user._id)) return res.status(403).json({ message: 'This job is assigned to another provider' });
      updated = await transition({ _id: booking._id, status: from, provider: user._id }, to, user, note);
    }
    if (updated) await notify(booking.customer, { type: 'status', title: `Booking ${to.toLowerCase()}`, body: `${booking.trackingNumber} is now: ${to}`, booking: booking._id });
  }

  if (!updated) return res.status(409).json({ message: 'Booking changed meanwhile, refresh and try again' });
  res.json(await withDetails(updated));
});

// ---- Pay from wallet (idempotent) ----
router.post('/:id/pay', requireRole('customer'), async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key || key.length < 8 || key.length > 100) return res.status(400).json({ message: 'Idempotency-Key header (8-100 chars) is required' });

  // A retry with the same key returns the original result and never charges again.
  const replay = await Transaction.findOne({ user: req.user._id, key });
  if (replay) {
    if (String(replay.booking) !== req.params.id) return res.status(409).json({ message: 'This Idempotency-Key was used for a different booking' });
    return res.json({ transaction: replay, replayed: true });
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking || String(booking.customer) !== String(req.user._id)) return res.status(404).json({ message: 'Booking not found' });
  if (booking.status === 'Cancelled') return res.status(409).json({ message: 'Cancelled bookings cannot be paid' });
  if (booking.paid) return res.status(409).json({ message: 'This booking is already paid' });

  const debited = await User.findOneAndUpdate(
    { _id: req.user._id, walletBalance: { $gte: booking.price } },
    { $inc: { walletBalance: -booking.price } },
    { new: true }
  );
  if (!debited) return res.status(402).json({ message: 'Not enough wallet balance. Top up and try again.' });

  let tx;
  try {
    tx = await Transaction.create({
      user: req.user._id, type: 'payment', amount: booking.price, booking: booking._id, key,
      balanceAfter: debited.walletBalance, reference: `PAY-${booking.trackingNumber}`,
    });
  } catch (err) {
    // Lost a race (same key or booking paid concurrently): put the money back.
    await User.updateOne({ _id: req.user._id }, { $inc: { walletBalance: booking.price } });
    if (err.code === 11000) {
      const again = await Transaction.findOne({ user: req.user._id, key });
      if (again) return res.json({ transaction: again, replayed: true });
      return res.status(409).json({ message: 'This booking is already paid' });
    }
    throw err;
  }
  await Booking.updateOne({ _id: booking._id }, { paid: true, paidAt: new Date() });
  await notify(req.user._id, { type: 'payment', title: 'Payment received', body: `PKR ${booking.price} for ${booking.trackingNumber}`, booking: booking._id });
  if (booking.provider) await notify(booking.provider, { type: 'payment', title: 'Customer paid', body: booking.trackingNumber, booking: booking._id });
  res.status(201).json({ transaction: tx, replayed: false, walletBalance: debited.walletBalance });
});

// ---- Receipt ----
router.get('/:id/receipt', async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(populate);
  if (!booking || !canAccessBooking(req.user, booking)) return res.status(404).json({ message: 'Booking not found' });
  const tx = await Transaction.findOne({ booking: booking._id, type: 'payment' });
  if (!tx) return res.status(404).json({ message: 'No payment found for this booking yet' });
  res.json({ booking, payment: tx, issuedAt: tx.createdAt });
});

export default router;
