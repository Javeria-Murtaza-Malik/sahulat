# Sahulat architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite (Tailwind, Router, Context, Axios, RHF)"]
    UI[Pages: customer / provider / admin]
    SC[socket.io-client + JWT]
  end
  subgraph Server["Node + Express 5"]
    MW[helmet, cors, rate limit,<br/>requireAuth, requireRole, ownership checks]
    R[REST routes: auth, providers, bookings,<br/>wallet, notifications, admin]
    SO[Socket.IO server<br/>JWT handshake, rooms:<br/>user:id, category:X, admins]
    N[notify(): save + push]
  end
  DB[(MongoDB / Mongoose<br/>users, providers, services, bookings,<br/>statushistories, transactions, notifications, counters)]
  ST[(Document storage<br/>Cloudinary, or server/uploads fallback)]

  UI -- "HTTPS + Bearer JWT" --> MW --> R --> DB
  SC -- "WebSocket + JWT" --> SO
  R --> N --> DB
  N --> SO
  R -- "Multer" --> ST
  SO -. "booking:status, job:new, notification" .-> SC
```

## Booking lifecycle

Requested → Accepted → On the way → In Progress → Completed. Cancel is allowed from Requested/Accepted/On the way
(customer, assigned provider, admin). Every change appends a `StatusHistory` row. The model blocks update and delete hooks,
and no API route edits it, so history is append-only.

## Security checks (all on the server)

- JWT (7 days) + bcrypt (cost 12). Role is read from the database on every request, never from the token or client.
- Admin sign-up needs `ADMIN_INVITE_CODE` (timing-safe compare).
- Ownership: customers see only their bookings, providers only their assigned jobs (or open jobs they are verified for), admins see all.
- Provider documents are served only to the owner or an admin.
- Wallet: atomic debit (`balance >= price`), unique index on `(user, Idempotency-Key)` and one payment per booking.
