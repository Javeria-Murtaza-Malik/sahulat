# Sahulat: services platform (MERN + Socket.IO)

FemHack 2026 · Saylani IT · MWAD-F Final · Batch 18. One app where customers book home and health services,
providers work jobs in real time, and admins run the marketplace.

## AI tools declaration
Built with help from Claude (Anthropic) as an AI coding assistant, as allowed by the event rules.
I review and must be able to explain every line before submission.

## Stack
React + Vite, Tailwind CSS, React Router, Context API, Axios, React Hook Form · Node.js + Express 5, JWT, bcrypt (`bcryptjs`),
Socket.IO, Multer (+ Cloudinary optional) · MongoDB + Mongoose.

## Quick demo (Windows, no database setup)
Install Node.js LTS, then double-click `start.bat`. It installs packages once, builds the web app, starts an
in-memory MongoDB with demo data, and opens http://localhost:5000. Password for all demo users: `Demo12345`.
Data resets each time it is restarted. The first run needs internet (packages and the MongoDB binary download).

## Run it (normal setup with a real MongoDB)

Prerequisites: Node 20+, MongoDB running locally (or an Atlas URI).

```bash
# 1. API
cd server
cp .env.example .env        # then edit JWT_SECRET, ADMIN_INVITE_CODE, SEED_PASSWORD
npm install
npm run seed                # creates services + demo users
npm run dev                 # http://localhost:5000

# 2. Web app (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

### Seeded users (password = `SEED_PASSWORD` from your `.env`)

| Role | Email | Notes |
|---|---|---|
| Admin | admin@sahulat.test | |
| Customer | customer1@sahulat.test | wallet PKR 20,000 |
| Customer | customer2@sahulat.test | wallet PKR 10,000 |
| Provider | provider1@sahulat.test | Plumbing, verified (Gulshan-e-Iqbal, North Nazimabad) |
| Provider | provider2@sahulat.test | Electrical, verified (DHA, Clifton, Gulshan-e-Iqbal) |
| Provider | provider3@sahulat.test | no application yet: use to demo upload + admin verify |

New admins can only sign up with `ADMIN_INVITE_CODE`.

## Core tasks status

| # | Task | Where |
|---|---|---|
| 1 | Auth and RBAC | `routes/auth.js`, `middleware/auth.js` |
| 2 | Provider management | `routes/providers.js`, `routes/admin.js`, `utils/upload.js` |
| 3 | Booking lifecycle | `routes/bookings.js`, `models/StatusHistory.js` (append-only) |
| 4 | Socket.IO + notifications | `utils/socket.js`, `utils/notify.js`, `routes/notifications.js` |
| 5 | Wallet + idempotency + receipt | `POST /api/bookings/:id/pay`, `routes/wallet.js`, `Receipt.jsx` |
| 6 | Admin dashboard | `routes/admin.js`, `AdminDashboard.jsx` |

Stretch goals (QR receipt, reviews, CSV/PDF export, availability calendar) are **not built yet**.

## Demo script (one booking, request to completion)
1. Window A: log in as `customer1`. Window B: log in as `provider1` (Plumbing).
2. A: book "Plumber visit" in Gulshan-e-Iqbal. B gets a live alert and the job appears in Open jobs.
3. B: Accept → Start travelling → Start work → Mark completed. A watches each status change live.
4. A: pay from wallet (retrying with the same key never double charges), open the receipt.
5. Admin: see counts and revenue update; filter bookings; verify `provider3` after they apply with documents.

## API
Import `docs/Sahulat.postman_collection.json` into Postman. Set `baseUrl`, run **Login** requests first; tokens are stored in collection variables.

## Known limitations (honest list)
- Not yet tested end to end in a browser by the author: run the demo script above before submitting and fix anything that breaks.
- Wallet money and revenue are simulated. No real payment gateway.
- Without `CLOUDINARY_URL`, documents are stored on local disk in `server/uploads` (gitignored) and served through an authenticated route.
- Login/register rate limiting is in-memory (resets on restart, single instance only).
- No automated tests yet.
