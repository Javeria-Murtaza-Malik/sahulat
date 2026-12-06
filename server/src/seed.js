import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Provider from './models/Provider.js';
import Service from './models/Service.js';
import Booking from './models/Booking.js';
import Counter from './models/Counter.js';
import Transaction from './models/Transaction.js';
import Notification from './models/Notification.js';
import StatusHistory from './models/StatusHistory.js';

const pass = process.env.SEED_PASSWORD;
if (!process.env.MONGO_URI || !pass) { console.error('Set MONGO_URI and SEED_PASSWORD in .env'); process.exit(1); }
await mongoose.connect(process.env.MONGO_URI);

// StatusHistory blocks deleteMany on purpose; use the raw collection for a full reset.
await Promise.all([User, Provider, Service, Booking, Counter, Transaction, Notification].map((m) => m.deleteMany({})));
await StatusHistory.collection.deleteMany({});

const services = await Service.insertMany([
  { name: 'Plumber visit', category: 'Plumbing', description: 'Leaks, taps, geysers', basePrice: 1500 },
  { name: 'Electrician visit', category: 'Electrical', description: 'Wiring, switches, fans', basePrice: 1200 },
  { name: 'AC service', category: 'Electrical', description: 'Gas check, cleaning', basePrice: 3500 },
  { name: 'Deep home cleaning', category: 'Cleaning', description: 'Per 2-bed apartment', basePrice: 6000 },
  { name: 'Doctor home visit', category: 'Health', description: 'General physician at home', basePrice: 2500 },
  { name: 'Lab sample collection', category: 'Health', description: 'Blood tests at home', basePrice: 800 },
  { name: 'Maths tutor (1 hour)', category: 'Tutoring', description: 'Matric / O-Level', basePrice: 1000 },
]);

const hash = await bcrypt.hash(pass, 12);
const mk = (name, email, role, extra = {}) => ({ name, email, role, passwordHash: hash, phone: '0300-0000000', ...extra });
const [admin, c1, c2, p1, p2, p3] = await User.insertMany([
  mk('Admin Sahulat', 'admin@sahulat.test', 'admin'),
  mk('Ayesha Customer', 'customer1@sahulat.test', 'customer', { walletBalance: 20000 }),
  mk('Bilal Customer', 'customer2@sahulat.test', 'customer', { walletBalance: 10000 }),
  mk('Imran Plumber', 'provider1@sahulat.test', 'provider'),
  mk('Sara Electrician', 'provider2@sahulat.test', 'provider'),
  mk('Dr. Hina', 'provider3@sahulat.test', 'provider'), // no profile yet: use this one to demo the application flow
]);
await Provider.insertMany([
  { user: p1._id, category: 'Plumbing', areas: ['Gulshan-e-Iqbal', 'North Nazimabad'], bio: 'Plumber, 8 years', status: 'verified', reviewedBy: admin._id, reviewedAt: new Date() },
  { user: p2._id, category: 'Electrical', areas: ['DHA', 'Clifton', 'Gulshan-e-Iqbal'], bio: 'Licensed electrician', status: 'verified', reviewedBy: admin._id, reviewedAt: new Date() },
]);
await Counter.create({ _id: `booking-${new Date().getFullYear()}`, seq: 0 });

console.log('Seeded. Logins (password = SEED_PASSWORD):');
console.log(' admin@sahulat.test | customer1@sahulat.test | customer2@sahulat.test');
console.log(' provider1@sahulat.test (Plumbing, verified) | provider2@sahulat.test (Electrical, verified) | provider3@sahulat.test (no application)');
console.log(`Services: ${services.length}`);
await mongoose.disconnect();
