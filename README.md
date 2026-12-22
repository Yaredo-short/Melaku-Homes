# Melaku Homes

A responsive real-estate website built with React, Vite and Supabase.

## Local development
1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set your Supabase project URL and publishable (anon) key in `.env`.
5. Run `npm run dev`.

## Render deployment
Create a Static Site from this GitHub repository. Build command: `npm install && npm run build`. Publish directory: `dist`. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables.

Only use the Supabase publishable/anon key in the browser. Never add a service-role or secret key to this repository. Configure Row Level Security policies before using production data.

Property examples shown when the database is empty are clearly marked as sample listings.
## Melaku Homes 30-day countdown emails
The admin dashboard displays the challenge countdown using the Africa/Addis_Ababa calendar. The scheduled email workflow runs daily at 04:00 UTC (07:00 AM Ethiopian standard time / 11:00 on the Ethiopian clock).

To activate email delivery:
1. Create a Resend account and verify a sender domain/address that Resend permits for production sending.
2. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Add these three repository secrets (never commit their values):
   - `MELAKU_REMINDER_EMAIL`: the recipient email address.
   - `RESEND_API_KEY`: your Resend API key.
   - `RESEND_FROM`: the verified sender, for example `Melaku Homes <updates@your-verified-domain.com>`.
4. Open **Actions → Melaku Homes daily countdown email** and use **Run workflow** to test delivery. Check the run log and the recipient inbox.

The workflow is scheduled daily; the email script sends only from December 23, 2026 through January 22, 2027 (30 days, Day 30 through Day 0). GitHub Actions scheduled runs can be delayed, so delivery is not guaranteed at the exact minute. The dashboard countdown does not depend on email delivery.
