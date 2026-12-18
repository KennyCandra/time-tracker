# Time Tracker: backend API

The REST API for the mobile app and the admin dashboard. Built with Fastify 5, strict TypeScript, Zod, TypeORM and Supabase (Postgres, Auth, Storage, Realtime).

## Setup

You need Node.js 20+ and Docker (for the local Supabase).

```bash
cd backend
npm install
npx supabase start            # first run downloads the images; prints the URLs and keys
cp .env.example .env          # then paste SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY from the output
npm run migration:run         # tables, constraints, RLS, storage buckets, realtime
npm run seed                  # demo users, shifts and entries
npm run dev                   # http://localhost:3000
```

- **API docs:** `http://localhost:3000/docs` (Swagger UI). Log in with `POST /auth/login`, then paste the access token into **Authorize**.
- **Database UI:** Supabase Studio at `http://localhost:54323`.
- If requests suddenly fail with a 500, check that Docker is running, then run `npx supabase start` again.

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the API and restarts it on changes |
| `npm run build` / `npm start` | Compiles to `dist/` and runs it |
| `npm run typecheck` | Type-checks only |
| `npm run migration:run` / `migration:revert` | Applies all migrations / undoes the last one |
| `npm run seed` | Deletes and recreates the demo data |
| `npm run openapi` | Writes `openapi.json`, the contract both apps generate their types from |
| `./scripts/smoke.sh` | End-to-end checks against a running API. Seed first; it changes the demo data |

### Environment variables

`.env.example` lists every variable. They are validated at startup, and the API refuses to start if one is missing or invalid.

| Variable | Purpose |
| --- | --- |
| `PORT`, `HOST`, `CORS_ORIGINS` | Where the API listens, and which web origins may call it |
| `APP_TIMEZONE` | Decides what "today" and "this week" mean. Default `Africa/Cairo` |
| `DATABASE_URL`, `DATABASE_SSL` | Postgres connection |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Auth and Storage. The service role key stays on the server |
| `SUPABASE_PUBLIC_URL` | Optional. The address put in signed file URLs; set it to the LAN address when testing on a phone |
| `PASSWORD_RESET_REDIRECT_URL` | Where the password reset email sends the user |
| `SEED_PASSWORD` | Password of every demo account |

## Test accounts

The password is `Demo1234!`.

- `admin@demo.com`: admin
- `employee@demo.com`: employee, clocked out, with a shift today
- `sara@demo.com`: employee, clocked in for over 6 hours without a break
- `youssef@demo.com`, `mariam@demo.com`, `karim@demo.com`: employees

The seed creates five employees with two weeks of shifts and entries, including overtime, late arrivals, missed breaks, corrections and unscheduled work, plus upcoming shifts. Seeding recreates the users, so log in again afterwards.

## Routes

| Area | Routes | Access |
| --- | --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/forgot-password` | Public |
| Profile | `GET /auth/me`, `POST /me/avatar` | Signed in |
| Time clock | `GET /time-entries/current`, `POST /time-entries/clock-in`, `/time-entries/clock-out`, `/time-entries/:id/breaks`, `PATCH /breaks/:id/end` | Own data |
| Own history | `GET /time-entries/my`, `GET /shifts/my` | Own data |
| Entries | `GET /time-entries`, `PATCH /time-entries/:id`, `PATCH /time-entries/:id/approve` | Admin, manager |
| Shifts | `GET /shifts`, `POST /shifts`, `PATCH /shifts/:id` | Admin, manager |
| Reports | `GET /reports/summary`, `/reports/export`, `/reports/kpis` | Admin, manager |
| Users | `GET /users` | Admin, manager |

Every error has the same shape: `{ "statusCode": 409, "error": "Conflict", "message": "You are already clocked in" }`.

## Folder structure

```
src/
  app.ts, server.ts       Fastify setup and startup
  data-source.ts          The one TypeORM connection pool
  config/env.ts           Validated environment variables
  entities/               TypeORM entities
  migrations/             The schema: tables, constraints, RLS, metrics view, realtime
  modules/<feature>/      routes.ts (HTTP), schemas.ts (Zod), service.ts (logic)
  plugins/                auth (JWT and roles) and the error handler
  lib/                    Dates, break rules, errors, Supabase clients
  scripts/openapi.ts      Writes openapi.json
  seed.ts, migrate.ts     Command-line entry points
scripts/smoke.sh          End-to-end checks
supabase/                 Local Supabase configuration
```

## Decisions

- **The database enforces the rules that must never break.** Overlapping shifts are blocked by an exclusion constraint, and a second open entry or running break by a unique index. Two requests at the same moment therefore can't both succeed, which a check in the code alone can't guarantee. `lib/errors.ts` turns a constraint violation into a readable 409 or 400.
- **One definition of every metric.** Worked, break, overtime and late minutes come from the `time_entry_metrics` view. Lists, KPIs, reports and the CSV all read it, so their numbers always agree.
- **Two layers of access control.** The API verifies the JWT and checks its `user_role` claim on every protected route. Row-level security protects the same tables when they are reached directly through Supabase, and decides who receives a realtime change. The claim is added by a Supabase access token hook, so a user can't set their own role.
- **Approval in order.** An entry can't be approved while an earlier finished entry of the same employee is still unapproved. The API returns a 409 that names the entry to approve first.
- **Server time only.** Clock-in, clock-out and break times come from the server, so changing the phone's clock has no effect.
- **Supabase Auth behind the API.** A new anon client is created for each login, because supabase-js keeps the session in memory and a shared client could mix up two users.

### Business rules

- Late means clocking in more than 5 minutes after the planned start.
- A 30 min break is required after 6 h of work, and 45 min after 9 h. The rules are rows in `break_rules` and are checked per entry.
- A shift lasts at most 16 hours. Back-to-back shifts are allowed.
- Weeks start on Sunday, in Cairo time.
