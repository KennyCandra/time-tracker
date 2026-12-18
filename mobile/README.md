# Time Tracker: employee mobile app

An Expo (SDK 58) app for employees. They can clock in and out, take breaks, see their shifts and
look back at their history. It talks only to the backend in `../backend`.

## Setup

```bash
cd mobile
npm install
cp .env.example .env.local      # then set EXPO_PUBLIC_API_URL
npm start                       # Expo dev server; press i for the iOS simulator
```

The backend must be running (`http://localhost:3000`, Swagger at `/docs`).

`.npmrc` sets `legacy-peer-deps`. Some packages, including `openapi-typescript` and `react-dom`
(an optional peer dependency of expo-router), declare peer ranges that are behind the SDK's React and
TypeScript versions.

### Running on a phone with Expo Go

1. Install **Expo Go** on the phone, and put the phone on the same Wi-Fi as the Mac.
2. Find the Mac's LAN IP (`ipconfig getifaddr en0`) and set it in `.env.local`:
   ```
   EXPO_PUBLIC_API_URL=http://192.168.1.22:3000
   EXPO_PUBLIC_SUPABASE_URL=http://192.168.1.22:54321
   ```
   `localhost` on a phone means the phone itself, so the LAN IP is required.
3. Run `npm start` and scan the QR code. After changing `.env.local`, restart with `npx expo start -c`.

### Test accounts

Password for both: `Demo1234!`

| Email               | Role                                              |
| ------------------- | ------------------------------------------------- |
| `employee@demo.com` | Employee (Omar Hassan)                            |
| `admin@demo.com`    | Admin (can also use the app to track their own time) |

## Scripts

| Command             | What it does                                                           |
| ------------------- | ---------------------------------------------------------------------- |
| `npm start`         | Expo dev server                                                        |
| `npm run typecheck` | `tsc --noEmit` (strict, `noUncheckedIndexedAccess`)                    |
| `npm run api:types` | Regenerates `src/api/schema.d.ts` from `../backend/openapi.json`       |

## Folder structure

```
app/                          expo-router routes (screens only)
  _layout.tsx                 providers (Query, Auth, Theme, fonts) and the auth gate
  (auth)/login|register|forgot
  (tabs)/_layout.tsx          tab bar; live updates and reminders
  (tabs)/index.tsx            Clock
  (tabs)/shifts.tsx           Shifts
  (tabs)/history.tsx          History
  (tabs)/profile.tsx          Profile
src/
  api/schema.d.ts             generated from the OpenAPI contract (do not edit)
  api/types.ts                DTO aliases derived from the contract
  api/client.ts               the single typed fetch wrapper (auth, refresh, ApiError)
  api/hooks.ts                one React Query hook per endpoint and all query keys
  api/queryClient.ts          query defaults; refetch when the app returns to the foreground
  auth/                       session store (SecureStore) and AuthProvider
  components/                 design-system pieces: Button, Card, Badge, Notice, Screen, ...
  features/<screen>/          components and helpers used by one screen
  lib/format.ts               all date, time and duration formatting (Africa/Cairo)
  lib/realtime.ts             live updates over a WebSocket
  lib/reminders.ts            local shift and break reminders
  theme/                      tokens (light and dark) and ThemeProvider
```

## Decisions

- **The contract is the source of types.** `schema.d.ts` is generated, and `types.ts` derives every
  DTO from it (`ResponseOf<'/time-entries/current', 'get'>`). No DTO is written by hand. The client
  checks paths, path params, query params and bodies at compile time, so `api.post('/auth/login')`
  without a body does not compile.
- **One client, no `fetch` in screens.** `src/api/client.ts` attaches the bearer token. On a 401 it
  refreshes once and retries. Concurrent 401s share one refresh request, and a request that
  failed with a token that has since been replaced just retries with the new one. If the refresh
  is rejected, the session is cleared, and the auth gate sends the user to sign in. Every failure
  becomes an `ApiError` with a message that can be shown to the user, including network errors.
- **The session lives outside React.** `sessionStore` holds the tokens, persists them to
  SecureStore and is read by the client. React subscribes to it with `useSyncExternalStore`. This
  lets the client sign the user out without a React dependency.
- **The auth gate** uses `Stack.Protected`. Only the group that matches the session can be reached,
  and expo-router redirects on its own when the session changes.
- **The server owns business rules.** Worked, break, overtime, late and planned minutes, the
  unscheduled flag and the break check all come from the API. The client only:
  - runs the live timer. It ticks from `clockIn` minus breaks, and `serverTime` corrects for the
    difference between the phone's clock and the server's.
  - shows display sums of `metrics` (today's total, the week card in History).
  - shows the length of a planned shift, which is the difference between its start and end.
- **Break-rule feedback** shows `breakCheck` from `/time-entries/current` while clocked in, and the
  `breakCheck` returned by clock-out afterwards.
- **Live updates.** `useLiveUpdates()` listens to `time_entries`, `breaks` and `shifts` over a Supabase
  Realtime WebSocket, so an approval, correction or shift change by an admin shows up by itself.
  Row-level security limits the stream to the employee's own rows. It needs the two
  `EXPO_PUBLIC_SUPABASE_*` variables; without them the app only uses the refreshes below.
- **Data freshness.** Clock actions invalidate the live status and every "my entries" query. Queries
  refetch when the app returns to the foreground, and the live status also refetches every minute.
  Pull to refresh only shows its spinner when the user pulls, not during background refetches.
- **History** has a *Week* view and an *All* view. *Week* loads the week's entries in one page so its
  totals are complete. *All* uses infinite scroll over every entry.
- **Dates.** All formatting uses `Intl` with `Africa/Cairo`, whatever timezone the phone is in.
  Weeks run Sunday to Saturday. Query days are `YYYY-MM-DD` local days.
- **Theme.** Light tokens come from the approved canvas. The dark palette keeps the same roles: blue
  for actions, orange for breaks and overtime, and dashed purple for unscheduled entries. The
  preference (System / Light / Dark) is saved on the device.
- **Reminders (bonus).** Local notifications are scheduled for 10 minutes before each upcoming shift
  starts and ends (the next 14 days), and for the moment a break is due while clocked in. Break
  reminders follow the live status: starting a break or clocking out removes them, and ending a break
  schedules them again from the time worked. A short explanation is shown once before the system
  permission prompt. Real push needs backend support, described in
  [BACKEND_REQUESTS.md](./BACKEND_REQUESTS.md).
- **Loading states** are skeletons shaped like the screen they stand in for, so the layout doesn't jump.

## Known gaps

- To see avatars on a phone, set `SUPABASE_PUBLIC_URL` in `backend/.env` to the Mac's LAN address,
  because a phone can't load `127.0.0.1`.
- Local notifications work in Expo Go. Remote push would need a development build and the backend
  work described above.
