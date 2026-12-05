#!/bin/bash
B=http://localhost:3000
J=/tmp/cj.txt
rm -f $J
EMAIL="smoke$(date +%s)@test.com"
PASS="Test@12345"
chk(){ printf "%-34s %s\n" "$1" "$2"; }
code(){ curl -s -o /tmp/out.txt -w "%{http_code}" "$@"; }

echo "=== 1. PUBLIC PAGES ==="
for p in / /doctors /medicines /hospitals /login /register /about /contact /privacy /terms /telemedicine /ambulance /blood-bank /diagnostics /international; do
  chk "GET $p" "$(code $B$p)"
done

echo "=== 2. PUBLIC API ==="
for p in /api/health /api/doctors /api/pharmacies/list /api/medicines/search?q=pa /api/blood/banks /api/settings/public /api/branding; do
  chk "GET $p" "$(code $B$p)"
done

echo "=== 3. REGISTER ==="
chk "POST /api/auth/register" "$(code -X POST $B/api/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"Smoke Test\",\"email\":\"$EMAIL\",\"phone\":\"017$(date +%s | tail -c 9)\",\"password\":\"$PASS\",\"agreeToTerms\":true}")"
head -c 300 /tmp/out.txt; echo

echo "=== 4. LOGIN WRONG PASSWORD (401/400 hobe) ==="
chk "POST /api/auth/login (wrong)" "$(code -X POST $B/api/auth/login -H 'Content-Type: application/json' -d "{\"identifier\":\"$EMAIL\",\"email\":\"$EMAIL\",\"password\":\"wrong\"}")"

echo "=== 5. LOGIN ==="
chk "POST /api/auth/login" "$(code -c $J -X POST $B/api/auth/login -H 'Content-Type: application/json' -d "{\"identifier\":\"$EMAIL\",\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
head -c 300 /tmp/out.txt; echo

echo "=== 6. AUTH ME ==="
chk "GET /api/auth/me" "$(code -b $J $B/api/auth/me)"
head -c 200 /tmp/out.txt; echo

echo "=== 7. PROTECTED (login chara 401 hobe) ==="
for p in /api/auth/me /api/orders/my-orders /api/appointments/my-appointments /api/wallet/me /api/notifications /api/cart; do
  chk "NOAUTH $p" "$(code $B$p)"
done

echo "=== 8. PATIENT API (login shoho) ==="
for p in /api/orders/my-orders /api/appointments/my-appointments /api/wallet/me /api/notifications /api/notifications/summary /api/cart /api/patients/me/medical-history /api/prescriptions /api/loyalty /api/user/profile; do
  chk "AUTH $p" "$(code -b $J $B$p)"
done

echo "=== 9. DOCTOR + SLOTS ==="
DID=$(curl -s $B/api/doctors | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo "first doctor id: ${DID:-NONE}"
if [ -n "$DID" ]; then
  chk "GET /api/doctors/$DID" "$(code $B/api/doctors/$DID)"
  chk "GET /api/doctors/$DID/slots" "$(code "$B/api/doctors/$DID/slots?date=$(date -d '+1 day' +%F)")"
  head -c 300 /tmp/out.txt; echo
fi

echo "=== 10. PROTECTED PAGES (login chara redirect 307/302 hobe) ==="
for p in /dashboard /dashboard/appointments /doctor /pharmacy /diagnostic /admin /cart /checkout; do
  chk "NOAUTH PAGE $p" "$(code $B$p)"
done

echo "=== 11. PROTECTED PAGES (login shoho 200 hobe) ==="
for p in /dashboard /dashboard/appointments /dashboard/orders /dashboard/profile /dashboard/notifications /cart /checkout /wallet; do
  chk "AUTH PAGE $p" "$(code -b $J $B$p)"
done

echo "=== 12. ROLE BYPASS (patient diye admin/doctor, 401/403/redirect hobe, 200 hole BUG) ==="
for p in /admin /doctor /pharmacy /diagnostic /api/admin/customers /api/admin/transactions /api/admin/backup /api/pharmacy/orders/list /api/doctor/earnings; do
  chk "PATIENT->$p" "$(code -b $J $B$p)"
done

echo "=== 13. TEST/MOCK ROUTES (404 hobe) ==="
chk "/api/test" "$(code $B/api/test)"

echo "=== 14. SECURITY HEADERS ==="
curl -sI $B/ | grep -iE "x-frame|x-content-type|strict-transport|referrer-policy|content-security" || echo "kono security header nai"

echo "=== 15. LOGOUT ==="
chk "POST /api/auth/logout" "$(code -b $J -X POST $B/api/auth/logout)"
chk "GET /api/auth/me (logout por)" "$(code -b $J $B/api/auth/me)"
