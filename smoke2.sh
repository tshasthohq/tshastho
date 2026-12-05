#!/bin/bash
B=http://localhost:3000
J=/tmp/cj2.txt; rm -f $J
EMAIL="smoke$(date +%s)@test.com"; PASS="Test@12345"
code(){ curl -s -o /tmp/out.txt -w "%{http_code}" "$@"; }
H='Content-Type: application/json'

echo "register: $(code -X POST $B/api/auth/register -H "$H" -d "{\"name\":\"Smoke Test\",\"email\":\"$EMAIL\",\"phone\":\"017$(date +%s | tail -c 9)\",\"password\":\"$PASS\",\"agreeToTerms\":true}")"
echo "login:    $(code -c $J -X POST $B/api/auth/login -H "$H" -d "{\"identifier\":\"$EMAIL\",\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"

echo "book:     $(code -b $J -X POST $B/api/appointments/book -H "$H" -d '{"doctorId":"doctor-dr01-001","date":"2026-11-29","time":"09:00","scheduleId":"cmw5zt6fi0009t51furonn46z","paymentMethod":"CASH","slotType":"IN_PERSON"}')"
cat /tmp/out.txt; echo

echo "book again (duplicate, 409/400 hobe): $(code -b $J -X POST $B/api/appointments/book -H "$H" -d '{"doctorId":"doctor-dr01-001","date":"2026-11-29","time":"09:00","scheduleId":"cmw5zt6fi0009t51furonn46z","paymentMethod":"CASH","slotType":"IN_PERSON"}')"
cat /tmp/out.txt; echo

echo "list:     $(code -b $J -X POST $B/api/appointments/list -H "$H" -d '{}')"
head -c 300 /tmp/out.txt; echo
echo "my-appts: $(code -b $J -X POST $B/api/appointments/my-appointments -H "$H" -d '{}')"
head -c 300 /tmp/out.txt; echo
echo "EMAIL=$EMAIL"
