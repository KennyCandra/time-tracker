# Backend requests

Things the mobile app needs from the API that do not exist yet. Nothing in the app is stubbed;
these items are improvements the backend should pick up.

## 1. Push tokens for real shift reminders

The app schedules **local** notifications 10 minutes before each upcoming shift starts and ends
(`src/lib/reminders.ts`). They are rebuilt from `GET /shifts/my` after sign-in and whenever shifts
are refreshed, so a shift a manager adds, moves or cancels only reaches the phone the next time
the app opens.

Real Expo push would need:

- a `push_tokens` table (`user_id`, `expo_push_token`, `platform`, `updated_at`, unique token);
- `POST /me/push-tokens` `{ token, platform }` to register a device, and
  `DELETE /me/push-tokens/:token` on sign-out;
- a job that sends "starts in 10 min" / "ends in 10 min" pushes through the Expo push service,
  and a push when a shift is created, changed or cancelled.

The app would then call `Notifications.getExpoPushTokenAsync()` after sign-in and register it.

## 2. Avatar URLs reachable from a phone

`POST /me/avatar` and `GET /auth/me` return signed URLs built from the backend's Supabase URL
(locally `http://127.0.0.1:54321/...`). A phone on the LAN cannot load `127.0.0.1`, so the avatar
only shows in the simulator. The backend should sign with a public base URL (for example a
`SUPABASE_PUBLIC_URL` setting, `http://<LAN IP>:54321` in development).
