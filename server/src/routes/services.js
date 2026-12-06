import { Router } from 'express';
import Service from '../models/Service.js';

const router = Router();
router.get('/', async (_req, res) => res.json(await Service.find({ active: true }).sort('category name')));
export default router;
