import 'dotenv/config';
import http from 'http';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { initSocket } from './utils/socket.js';
import auth from './routes/auth.js';
import services from './routes/services.js';
import providers from './routes/providers.js';
import bookings from './routes/bookings.js';
import wallet from './routes/wallet.js';
import notifications from './routes/notifications.js';
import admin from './routes/admin.js';

for (const k of ['MONGO_URI', 'JWT_SECRET', 'ADMIN_INVITE_CODE']) {
  if (!process.env[k]) { console.error(`Missing ${k} in .env (see .env.example)`); process.exit(1); }
}

const app = express();
const server = http.createServer(app);
initSocket(server);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', auth);
app.use('/api/services', services);
app.use('/api/providers', providers);
app.use('/api/bookings', bookings);
app.use('/api/wallet', wallet);
app.use('/api/notifications', notifications);
app.use('/api/admin', admin);

// Serve the built React app (client/dist) from the same port, if it exists.
const dist = path.resolve('..', 'client', 'dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist));
  app.use((req, res, next) => (req.method === 'GET' && !req.path.startsWith('/api') ? res.sendFile(path.join(dist, 'index.html')) : next()));
}

app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.name === 'MulterError' || /Only PDF/.test(err.message)) return res.status(400).json({ message: err.message });
  if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on our side' });
});

await mongoose.connect(process.env.MONGO_URI);
await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes())); // make sure unique/idempotency indexes exist
const port = process.env.PORT || 5000;
server.listen(port, () => console.log(`Sahulat API + sockets on :${port}`));
