# Time Tracker · Admin dashboard

The web dashboard for admins and managers. It shows a live overview, lets you review, correct and approve time entries, plan shifts by week, and run reports with CSV export.

Built with Vite, React 19, strict TypeScript, Tailwind CSS v4, React Router, TanStack Query and (for realtime only) supabase-js.

## Setup

The backend must be running at `http://localhost:3000`. See `../backend`.

```bash
cd dashboard
cp .env.example .env          # then paste the local anon key (see below)
npm install
npm run dev                   # http://localhost:5173 (the backend's CORS allows this origin)
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server on port 5173 |
| `npm run build` | Type-checks (`tsc -b`) and builds to `dist/` |
| `npm run typecheck` | Type-checks only |
| `npm run lint` | Runs oxlint |
| `npm run api:types` | Regenerates `src/api/schema.d.ts` from `../backend/openapi.json` |

### Environment variables

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000` | Backend base URL |
| `VITE_SUPABASE_URL` | `http://127.0.0.1:54321` | Local Supabase, used for Realtime |
| `VITE_SUPABASE_ANON_KEY` | `SUPABASE_ANON_KEY` from `backend/.env` | Public anon key for Realtime |

If either Supabase variable is empty, the dashboard still works without live updates and shows "Not live".

### Test accounts

These come from the backend seed. The password is `Demo1234!`.

- `admin@demo.com`: admin, full access.
- `employee@demo.com`: employee. The dashboard refuses this account with an "Admins only" screen.

## Folder structure

```
src/
  main.tsx, App.tsx      Providers (Query, Router, Auth, Toasts) and routes
  api/
    schema.d.ts          Generated from the OpenAPI contract (do not edit)
    types.ts             DTO and request types derived from schema.d.ts
    client.ts            The single fetch wrapper (auth, refresh, ApiError)
    hooks.ts             One TanStack Query hook per endpoint and all query keys
  auth/
    session.ts           Session store persisted to localStorage
    AuthProvider.tsx     login / logout; useAuth.ts exposes them
    RequireAdmin.tsx     Route guard: redirect to /login, refuse non-admins
  components/            Layout, Sidebar, Modal, Table, Badge, KpiTile, Card, Form, ...
  lib/
    format.ts            All date, time and duration display (Intl, Africa/Cairo)
    time.ts              Local-day maths and Cairo-offset ISO timestamps
    realtime.ts          Supabase Realtime subscription and Live status
    theme.ts             Light/dark toggle
    searchParams.ts      Filters kept in the URL
    store.ts             A tiny observable store shared by React and non-React code
  pages/
    Login, Overview, Entries, Shifts, Reports (+ page-specific parts in subfolders)
```

## How it works

### API client

All requests go through `api.get / post / patch / download` in `src/api/client.ts`. Paths, path params, query, body and response types all come from the OpenAPI contract, so a typo in a path or an unknown filter value fails to compile. Pages never call `fetch`.

- The bearer token is attached from the session store.
- On a 401 the client refreshes once and then retries the request. Concurrent 401s share one refresh. If a request comes back 401 after another request has already refreshed the token, it just retries with the new token.
- A failed refresh clears the session. The auth provider then clears the query cache, and the route guard sends the user to `/login`.
- Non-2xx responses throw `ApiError` carrying the server's `message`. That message is written for users, so it is shown as-is, for example the 409 shift-overlap text.

### Server data

TanStack Query caches all server data. Query keys are defined once in `hooks.ts`, nested so that invalidating a prefix covers a whole family. Each mutation invalidates the data it affects: correcting or approving an entry refreshes entries and reports, and changing a shift refreshes shifts and reports.

### Realtime

`useLiveUpdates()` runs once inside the dashboard layout:

1. It lazily loads supabase-js and creates a client with session persistence turned off. Auth stays in the backend.
2. It calls `supabase.realtime.setAuth(accessToken)` with the admin's token, and calls it again whenever the session store changes (that is, after each token refresh).
3. It subscribes to `postgres_changes` on `public.time_entries`. Row-level security allows admins to read every row because the JWT carries `user_role`. Each change invalidates the entry, KPI and report queries.
4. The channel status drives the Live indicator on the overview.

Break rows are not in the Realtime publication (see `BACKEND_REQUESTS.md`), so the KPIs also refetch every 60 s as a fallback.

## Decisions

- **No business logic on the client.** Worked time, overtime, lateness and "unscheduled" all come from the server's `metrics` and `unscheduled` fields. The only arithmetic in the client is display: summing the server's per-employee daily rows into one bar per day for the overview chart, and the elapsed timer on the live board.
- **Africa/Cairo everywhere.** `lib/time.ts` treats a "day" as a `YYYY-MM-DD` Cairo day, the format the API takes. It builds timestamps with the correct Cairo offset for that date, so summer time is handled. "Copy last week" moves shifts by wall-clock days rather than by 7 × 24 h.
- **Overnight shifts.** In the shift form, an end time at or before the start time means the shift ends the next day, and the form says so. The server still enforces its own limits, for example the 16 h maximum.
- **Corrections send only the changed times** plus the required note, so the audit trail records exactly what changed.
- **Copy last week** posts each shift independently with `Promise.allSettled`. One clash does not block the rest, and the result dialog lists every clash with the API's own reason.
- **Filters live in the URL** on Entries, Shifts (week) and Reports, so views survive a reload and can be shared.
- **Theming.** Brand colours are Tailwind theme tokens. Surfaces and tints are semantic tokens backed by CSS variables that switch under `.dark`, so components need almost no `dark:` variants. An inline script in `index.html` applies the saved theme before first paint.
- **Native `<dialog>`** for modals, which gives focus trapping, Escape to close and a backdrop without a library.
- **TypeScript 5.9**, because `openapi-typescript` requires TypeScript 5 as a peer dependency.
- **Design deviations.** Shifts and Reports are separate pages, as the brief asks, although the design shows them on one canvas. The entries "status" and "shift" filters are segmented controls, because the API filter is three-way (any, scheduled or unscheduled). The design's "new worked time" preview in the correction panel was left out, because computing it would mean calculating metrics on the client.
