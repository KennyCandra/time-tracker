#!/usr/bin/env bash
# End-to-end smoke test of the API. Usage: API=http://127.0.0.1:3000 ./scripts/smoke.sh
# Needs a freshly seeded database (employee@demo.com must not be clocked in).
set -euo pipefail

API="${API:-http://127.0.0.1:3000}"
PASSWORD="${SEED_PASSWORD:-Demo1234!}"
pass=0; fail=0

json() { python3 -c "import sys,json; d=json.load(sys.stdin); print($1)"; }
check() { # name expected actual
  if [[ "$2" == "$3" ]]; then echo "  ✓ $1"; pass=$((pass+1)); else echo "  ✗ $1 (expected $2, got $3)"; fail=$((fail+1)); fi
}
status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
login() {
  curl -s -XPOST "$API/auth/login" -H 'content-type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$PASSWORD\"}" | json "d['session']['accessToken']"
}

echo "Auth"
check "health"              200 "$(status "$API/health")"
check "bad password → 401"  401 "$(status -XPOST "$API/auth/login" -H 'content-type: application/json' -d '{"email":"employee@demo.com","password":"wrong"}')"
check "invalid body → 400"  400 "$(status -XPOST "$API/auth/login" -H 'content-type: application/json' -d '{"email":"x"}')"
check "no token → 401"      401 "$(status "$API/auth/me")"
EMP=$(login employee@demo.com); ADM=$(login admin@demo.com)
E=(-H "authorization: Bearer $EMP"); A=(-H "authorization: Bearer $ADM")
check "employee role claim" employee "$(curl -s "$API/auth/me" "${E[@]}" | json "d['role']")"
check "admin role claim"    admin    "$(curl -s "$API/auth/me" "${A[@]}" | json "d['role']")"
check "employee → admin route 403" 403 "$(status "$API/time-entries" "${E[@]}")"
RT=$(curl -s -XPOST "$API/auth/login" -H 'content-type: application/json' -d "{\"email\":\"employee@demo.com\",\"password\":\"$PASSWORD\"}" | json "d['session']['refreshToken']")
NEW=$(curl -s -XPOST "$API/auth/refresh" -H 'content-type: application/json' -d "{\"refreshToken\":\"$RT\"}" | json "d['accessToken']")
check "refresh → working token" employee "$(curl -s "$API/auth/me" -H "authorization: Bearer $NEW" | json "d['role']")"
check "bad refresh token → 401" 401 "$(status -XPOST "$API/auth/refresh" -H 'content-type: application/json' -d '{"refreshToken":"nope"}')"

echo "Time clock"
ENTRY=$(curl -s -XPOST "$API/time-entries/clock-in" "${E[@]}" | json "d['id']")
check "double clock-in → 409" 409 "$(status -XPOST "$API/time-entries/clock-in" "${E[@]}")"
BREAK=$(curl -s -XPOST "$API/time-entries/$ENTRY/breaks" "${E[@]}" | json "d['id']")
check "second break → 409"  409 "$(status -XPOST "$API/time-entries/$ENTRY/breaks" "${E[@]}")"
check "end break"           200 "$(status -XPATCH "$API/breaks/$BREAK/end" "${E[@]}")"
check "clock-out"           200 "$(status -XPOST "$API/time-entries/clock-out" "${E[@]}")"
check "clock-out again → 409" 409 "$(status -XPOST "$API/time-entries/clock-out" "${E[@]}")"
check "my entries"          200 "$(status "$API/time-entries/my" "${E[@]}")"
check "my shifts"           200 "$(status "$API/shifts/my" "${E[@]}")"

echo "Admin"
check "correction without note → 400" 400 "$(status -XPATCH "$API/time-entries/$ENTRY" "${A[@]}" -H 'content-type: application/json' -d '{"clockIn":"2026-01-01T08:00:00Z"}')"
check "approve"             approved "$(curl -s -XPATCH "$API/time-entries/$ENTRY/approve" "${A[@]}" | json "d['status']")"
check "all entries"         200 "$(status "$API/time-entries?status=pending" "${A[@]}")"
check "week shifts"         200 "$(status "$API/shifts" "${A[@]}")"
check "summary"             200 "$(status "$API/reports/summary?period=week" "${A[@]}")"
check "kpis"                200 "$(status "$API/reports/kpis" "${A[@]}")"
check "csv export"          200 "$(status "$API/reports/export?period=month" "${A[@]}")"

echo "Shift rules"
EMP_ID=$(curl -s "$API/auth/me" "${E[@]}" | json "d['id']")
# Next Saturday (no seeded shifts) at Cairo local times → ISO with the right offset.
at() { python3 -c "
from datetime import date, datetime, timedelta; from zoneinfo import ZoneInfo
d = date.today() + timedelta(days=(5 - date.today().weekday()) % 7 or 7)
h, m = map(int, '$1'.split(':'))
print(datetime(d.year, d.month, d.day, h, m, tzinfo=ZoneInfo('Africa/Cairo')).isoformat())"; }
shift() { # start end → POST /shifts, prints "<status> <id>"
  curl -s -w ' %{http_code}' -XPOST "$API/shifts" "${A[@]}" -H 'content-type: application/json' \
    -d "{\"userId\":\"$EMP_ID\",\"plannedStart\":\"$(at "$1")\",\"plannedEnd\":\"$(at "$2")\",\"location\":\"Smoke test\"}"
}
patch_shift() { status -XPATCH "$API/shifts/$1" "${A[@]}" -H 'content-type: application/json' -d "$2"; }
idof() { echo "${1% *}" | json "d.get('id', '')"; }

R=$(shift 09:00 17:00); check "create shift"            201 "${R##* }"; S1=$(idof "$R")
R=$(shift 15:00 23:00); check "overlapping shift → 409" 409 "${R##* }"
R=$(shift 00:00 17:00); check "17 h shift (also overlapping) → 400" 400 "${R##* }"
R=$(shift 17:00 21:00); check "back-to-back shift"      201 "${R##* }"; S2=$(idof "$R")
check "cancel shift"                                    200 "$(patch_shift "$S1" '{"cancelled":true}')"
R=$(shift 09:00 17:00); check "same slot after cancel"  201 "${R##* }"; S3=$(idof "$R")
check "restore overlapping shift → 409"                 409 "$(patch_shift "$S1" '{"cancelled":false}')"
for s in "$S2" "$S3"; do patch_shift "$s" '{"cancelled":true}' >/dev/null; done # leave no active test shifts

echo "Unscheduled work"
TODAY_SHIFT=$(curl -s "$API/time-entries/current" "${E[@]}" | json "(d['todayShift'] or {}).get('id', '')")
[[ -n "$TODAY_SHIFT" ]] && patch_shift "$TODAY_SHIFT" '{"cancelled":true}' >/dev/null
check "clock-in without shift is unscheduled" True "$(curl -s -XPOST "$API/time-entries/clock-in" "${E[@]}" | json "d['unscheduled']")"
check "clock-out"                             200  "$(status -XPOST "$API/time-entries/clock-out" "${E[@]}")"
[[ -n "$TODAY_SHIFT" ]] && patch_shift "$TODAY_SHIFT" '{"cancelled":false}' >/dev/null
check "filter unscheduled" True "$(curl -s "$API/time-entries?scheduled=unscheduled" "${A[@]}" | json "d['total'] >= 1 and all(i['unscheduled'] for i in d['items'])")"
check "kpi unscheduledThisWeek" True "$(curl -s "$API/reports/kpis" "${A[@]}" | json "d['unscheduledThisWeek'] >= 1")"

echo "Metrics consistency (one definition: time_entry_metrics view)"
read -r WFROM WTO < <(python3 -c "
from datetime import date, timedelta
d = date.today() - timedelta(days=7); s = d - timedelta(days=(d.weekday() + 1) % 7)
print(s, s + timedelta(days=6))")
LIST_SUM=$(curl -s "$API/time-entries/my?from=$WFROM&to=$WTO&pageSize=100" "${E[@]}" | json "sum(i['metrics']['workedMinutes'] for i in d['items'])")
REPORT_SUM=$(curl -s "$API/reports/summary?period=week&from=$WFROM&to=$WTO&userId=$EMP_ID" "${A[@]}" | json "d['totals']['workedMinutes']")
check "list worked minutes == report worked minutes ($WFROM..$WTO)" "$LIST_SUM" "$REPORT_SUM"

# A past scheduled entry: correct its clock-in to 5 min 20 s after the planned start.
read -r PAST_ID PAST_DAY LATE_IN FIRST_BREAK < <(curl -s "$API/time-entries/my?from=$WFROM&to=$WTO&pageSize=100" "${E[@]}" | python3 -c "
import sys, json
from datetime import datetime, timedelta
e = next(i for i in json.load(sys.stdin)['items'] if i['shift'] and i['clockOut'] and i['breaks'])
ps = datetime.fromisoformat(e['shift']['plannedStart'].replace('Z', '+00:00'))
print(e['id'], e['clockIn'][:10], (ps + timedelta(minutes=5, seconds=20)).isoformat(), e['breaks'][0]['startAt'])")
LATE=$(curl -s -XPATCH "$API/time-entries/$PAST_ID" "${A[@]}" -H 'content-type: application/json' \
  -d "{\"clockIn\":\"$LATE_IN\",\"note\":\"Smoke: 5 min 20 s late\"}" | json "d['metrics']['lateMinutes']")
check "5 min 20 s late → lateMinutes 5" 5 "$LATE"
check "same entry counts as late in the report" True "$(curl -s "$API/reports/summary?period=day&from=$PAST_DAY&to=$PAST_DAY&userId=$EMP_ID" "${A[@]}" | json "d['totals']['lateArrivals'] >= 1")"

echo "Corrections"
BEFORE_BREAK=$(python3 -c "from datetime import datetime, timedelta; print((datetime.fromisoformat('$FIRST_BREAK'.replace('Z', '+00:00')) - timedelta(minutes=1)).isoformat())")
check "clock-out before a break → 400 (was 500)" 400 "$(status -XPATCH "$API/time-entries/$PAST_ID" "${A[@]}" -H 'content-type: application/json' -d "{\"clockOut\":\"$BEFORE_BREAK\",\"note\":\"Smoke: invalid\"}")"
check "clock-out before clock-in → 400 (DB constraint)" 400 "$(status -XPATCH "$API/time-entries/$PAST_ID" "${A[@]}" -H 'content-type: application/json' -d "{\"clockOut\":\"2000-01-01T00:00:00Z\",\"note\":\"Smoke: invalid\"}")"

echo "Approval order"
SARA_ID=$(curl -s "$API/users" "${A[@]}" | json "[u['id'] for u in d if u['email']=='sara@demo.com'][0]")
read -r NEWEST OLDEST < <(curl -s "$API/time-entries?userId=$SARA_ID&pageSize=100" "${A[@]}" | json "' '.join((lambda u: [u[0]['id'], u[-1]['id']])([i for i in d['items'] if i['clockOut'] and i['status']!='approved']))")
check "newer entry flagged as blocked" True "$(curl -s "$API/time-entries?userId=$SARA_ID&pageSize=100" "${A[@]}" | json "next(i['approvalBlocked'] for i in d['items'] if i['id']=='$NEWEST')")"
check "approve out of order → 409" 409 "$(status -XPATCH "$API/time-entries/$NEWEST/approve" "${A[@]}")"
check "approve oldest first → 200" 200 "$(status -XPATCH "$API/time-entries/$OLDEST/approve" "${A[@]}")"

echo; echo "$pass passed, $fail failed"
[[ $fail -eq 0 ]]
