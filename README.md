# Time Tracker

A time clock for employees, a REST API and an admin dashboard, connected as one system.

| Folder | What it is | Stack |
| --- | --- | --- |
| [`mobile/`](./mobile/README.md) | Employee app: clock in and out, breaks, shifts, history | Expo, React Native, TypeScript |
| [`backend/`](./backend/README.md) | REST API, database migrations and seed data | Fastify, TypeORM, Supabase, TypeScript |
| [`dashboard/`](./dashboard/README.md) | Admin dashboard: live board, entries, shift planner, reports | React (Vite), Tailwind CSS, TypeScript |

`design/` holds the UI designs both apps follow.

## Videos

- Walkthrough (4–5 min): _link to be added_
- Strength Showcase, Backend (2–3 min): https://drive.google.com/file/d/1M5Zs9RF52zMw9C8-z8iNnen5sqOqipwJ/view?usp=sharing

## Run it locally

You need Node.js 20+ and Docker. Start the parts in this order; each README has the details.

1. **Backend:** start Supabase, run the migrations, seed, then `npm run dev` → `http://localhost:3000` (Swagger UI at `/docs`)
2. **Dashboard:** `npm run dev` → `http://localhost:5173`
3. **Mobile:** `npm start`, then scan the QR code with Expo Go

## Test accounts

The password for every account is `Demo1234!`.

| Email | Role | Use it for |
| --- | --- | --- |
| `admin@demo.com` | Admin | The dashboard |
| `employee@demo.com` | Employee | The mobile app: clocked out, ready to clock in |
| `sara@demo.com` | Employee | The mobile app: past 6 h of work without a break, so the break warning shows |

## How it fits together

```
Mobile app ──┐                        ┌── Supabase Auth (logins, JWT with a user_role claim)
             ├── HTTPS ── Fastify API ─┼── Postgres (constraints, metrics view, row-level security)
Dashboard ───┘                        └── Storage (avatars, CSV exports)
     ▲
     └──────── WebSocket ── Supabase Realtime (changes, filtered by row-level security)
```

- The API is the only way either app writes data. The WebSocket only tells an app that something changed, and the app then refetches from the API.
- Both apps generate their types from `backend/openapi.json`, so a contract change shows up as a compile error.
