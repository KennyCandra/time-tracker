# Backend requests

Nothing here blocks the dashboard. Each item lists the workaround in use today.

1. **Include the shift location in `GET /reports/kpis` → `clockedInNow[]`.**
   The design shows "Cairo HQ · since 07:58" on the live board, but the KPI payload has no location.
   - Workaround: the board shows "since 07:58" only.

2. **Return planned minutes for the week in `GET /reports/kpis`.**
   The design's "of 200 h planned" hint needs it.
   - Workaround: the overview takes it from `GET /reports/summary` totals for the KPI week.
