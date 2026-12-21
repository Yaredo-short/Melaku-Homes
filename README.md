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