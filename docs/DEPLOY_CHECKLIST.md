# Tshastho - Production Deploy Checklist (Netlify)

## 1. Deploy-er age (Codespace-e)
- [ ] `tc` clean
- [ ] `npx next build` local-e pass kore
- [ ] `npx prisma migrate status` = "Database schema is up to date"
- [ ] Live DB backup nao: `pg_dump "$DIRECT_URL" --no-owner --no-acl -Fc -f ~/backup-DATE.dump`
- [ ] `git check-ignore -v .env .env.local` (duto-i ignored dekhate hobe)
- [ ] Notun migration thakle: age backup, tarpor `npx prisma migrate deploy` (kokhono `db push` na)

## 2. Netlify Environment variables (shudhu naam, value Netlify dashboard-e boshao)
**Core (must):** DATABASE_URL, DIRECT_URL, JWT_SECRET, JWT_ACCESS_SECRET, AUTH_SECRET, NEXTAUTH_SECRET, NEXTAUTH_URL,
NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SITE_URL, APP_URL, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
CRON_SECRET, REPORT_VERIFY_SECRET, NODE_ENV=production
**Payment:** BKASH_APP_KEY, BKASH_APP_SECRET, SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASS, SSLCOMMERZ_SANDBOX (live-e false)
**PAYMENTS_MOCK_MODE: production-e kokhono on thakbe na (unset ba false)**
**SMS (diagnostic):** SMS_PROVIDER (bulksmsbd | greenweb), SMS_API_KEY, SMS_SENDER_ID
**WhatsApp:** META_WHATSAPP_TOKEN, META_WHATSAPP_PHONE_ID, META_WHATSAPP_VERIFY_TOKEN, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM
**Email:** SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, RESEND_API_KEY, EMAIL_FROM
**Push:** NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
**AI/OCR:** OPENAI_API_KEY, GOOGLE_VISION_API_KEY, OCR_PROVIDER
**Video:** NEXT_PUBLIC_LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET
**Login:** NEXT_PUBLIC_GOOGLE_CLIENT_ID

Niyom: secret kokhono `NEXT_PUBLIC_` diye shuru hobe na. Prottek secret notun/lomba hobe, dev-er value production-e na.

## 3. Production safety
- [ ] PAYMENTS_MOCK_MODE off, SSLCOMMERZ_SANDBOX=false (live key dile)
- [ ] CRON_SECRET set, cron endpoint-gulo secret chara khola jay na (test koro)
- [ ] Supabase bucket `tshastho_private_docs` PRIVATE
- [ ] Owner password strong, test account/staff delete ba disable
- [ ] `/api/health` = ok:true

## 4. Deploy-er por smoke test
- [ ] Owner login, Staff login (permission limit thik)
- [ ] Notun patient + order + payment, memo/label print
- [ ] Lab result entry, verify, report print, QR verify
- [ ] Refund + order cancel (test order-e), Accounts/Finance-e dekha
- [ ] Commission + Order Pay + statement
- [ ] Report share (WhatsApp/SMS), Due page reminder
- [ ] Lab QC entry
- [ ] bKash/SSLCommerz sandbox payment

## 5. Backup
- [ ] GitHub secrets: BACKUP_DB_URL (Session pooler), BACKUP_PASSPHRASE
- [ ] Repo private; Actions-e "DB backup" -> Run workflow, ekbar manual test
- [ ] Ekbar restore drill (notun empty DB-te) - na korle backup-er proman nai
- [ ] BACKUP_PASSPHRASE password manager-e rakho

## 6. Monitoring
- [ ] UptimeRobot (free): https://YOUR-DOMAIN/api/health, 5 min interval, email/SMS alert
- [ ] Netlify deploy failed notification on
- [ ] GitHub Actions failure email on

## 7. Rollback
- App: Netlify -> Deploys -> purono successful deploy-te "Publish deploy"
- DB: migration shudhu forward. Destructive migration-er age backup. Problem hole backup theke restore.

## 8. Go-live setup (ekbar)
- [ ] Test, package, price, referrer/doctor commission rate
- [ ] Letterhead, signers, branding, payment-setup
- [ ] Report Templates -> Starter load, Snippets -> starter
- [ ] QC control add (Owner)
- [ ] Staff + permission + attendance/HR setup

## 9. Scheduled jobs (cron) - netlify.toml-e schedule nei, external scheduler lagbe
Ei endpoint-gulo CRON_SECRET diye protected. Ekta scheduler (cron-job.org free, ba GitHub Actions schedule) theke roj/ghonta-y dakte hobe:
- /api/internal/blood/reminders
- /api/internal/blood/plan-reminders
- /api/internal/blood/camp-reminders
- /api/internal/blood/request-followups
- /api/internal/expiry/scan
- /api/internal/retention/purge
- [ ] Prottek-ta-r method/header (secret kon header-e jay) route file dekhe thik koro
- [ ] Scheduler-e ekbar manual call kore 200 pao ki na dekho
- [ ] Secret chara call korle 401 ashe ki na dekho
