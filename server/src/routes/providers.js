import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import Provider from '../models/Provider.js';
import Service from '../models/Service.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { upload, storeDocuments, UPLOAD_DIR } from '../utils/upload.js';

const router = Router();
router.use(requireAuth);

// Provider applies (or re-applies after rejection) with documents.
router.post('/apply', requireRole('provider'), upload.array('documents', 3), async (req, res) => {
  const { category, areas, bio } = req.body;
  const categories = await Service.distinct('category');
  if (!categories.includes(category)) return res.status(400).json({ message: 'Choose a valid category' });
  if (!req.files?.length) return res.status(400).json({ message: 'Upload at least one document (CNIC, certificate, etc.)' });

  const existing = await Provider.findOne({ user: req.user._id });
  if (existing?.status === 'verified') return res.status(409).json({ message: 'You are already verified' });

  const documents = await storeDocuments(req.files);
  const data = {
    category,
    areas: String(areas || '').split(',').map((a) => a.trim()).filter(Boolean),
    bio, documents, status: 'pending',
  };
  const profile = await Provider.findOneAndUpdate({ user: req.user._id }, { $set: data, $unset: { reviewNote: 1, reviewedAt: 1, reviewedBy: 1 } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  res.status(201).json(profile);
});

router.get('/me', requireRole('provider'), async (req, res) => res.json(await Provider.findOne({ user: req.user._id })));

// Customers can see verified providers (verified badge) for a category.
router.get('/verified', requireRole('customer', 'admin'), async (req, res) => {
  const filter = { status: 'verified' };
  if (req.query.category) filter.category = String(req.query.category);
  const list = await Provider.find(filter).populate('user', 'name');
  res.json(list.map((p) => ({ id: p.user._id, name: p.user.name, category: p.category, areas: p.areas, verified: true })));
});

// Documents are private: only the owning provider or an admin may open them.
router.get('/files/:name', async (req, res) => {
  const name = path.basename(req.params.name);
  const owner = await Provider.findOne({ 'documents.key': name, 'documents.storage': 'local' });
  if (!owner) return res.status(404).json({ message: 'File not found' });
  if (req.user.role !== 'admin' && String(owner.user) !== String(req.user._id)) return res.status(403).json({ message: 'Not allowed' });
  const file = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(file)) return res.status(404).json({ message: 'File not found' });
  res.sendFile(file);
});

export default router;
