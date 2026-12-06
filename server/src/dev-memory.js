// One-command demo: starts an in-memory MongoDB, seeds demo data, then starts the API
// (which also serves the built React app). Data resets every time this is restarted.
import 'dotenv/config';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET ||= 'demo-only-jwt-secret-change-me';
process.env.ADMIN_INVITE_CODE ||= 'femhack2026';
process.env.SEED_PASSWORD ||= 'Demo12345';
process.env.CLIENT_URL = 'http://localhost:5000';

console.log('Starting in-memory MongoDB (first run downloads it, please wait)...');
const mem = await MongoMemoryServer.create();
process.env.MONGO_URI = mem.getUri('sahulat');

await import('./seed.js'); // demo users and services
await import('./index.js'); // API + sockets + web app on :5000
