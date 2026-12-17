# Backend requests

Nothing here blocks the dashboard. Each item lists the workaround in use today.

1. **Add `public.breaks` to the `supabase_realtime` publication.**
   At the moment, starting or ending a break doesn't emit a Realtime event, so "On break" on the live board only updates when the KPIs refetch, every 60 s.
   - Workaround: `useKpis` polls every 60 s.

2. **Include the shift location in `GET /reports/kpis` → `clockedInNow[]`.**
   The design shows "Cairo HQ · since 07:58" on the live board, but the KPI payload has no location.
   - Workaround: the board shows "since 07:58" only.

3. **Return planned minutes for the week in `GET /reports/kpis`.**
   The design's "of 200 h planned" hint needs it.
   - Workaround: the overview takes it from `GET /reports/summary` totals for the KPI week.
