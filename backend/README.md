# Time Tracker Backend

REST API for the Time Tracker app. Built with Fastify 5, TypeScript, Zod and Supabase (Auth, Postgres, Storage).

## Requirements

- Node.js and npm
- A Supabase project (Auth, database and a private storage bucket named avatars)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create the env file from the example and fill in the values:

   ```bash
   copy .env.example .env
   ```

3. Start the dev server:

   ```bash
   npm run dev
   ```

The API listens on http://localhost:3000 by default.

## Database setup

Run this once on a new Supabase project, before the first start:

1. Open the Supabase SQL Editor, paste the whole file supabase/schema.sql and run it. It creates the tables, indexes, row level security policies, the Realtime publication and the default break rules.
2. Go to Authentication > Hooks, enable "Customize Access Token (JWT) Claims" and select the function public.custom_access_token_hook. Without it every user is treated as an employee, because the policies read the user_role claim from the token.
3. Go to Storage and create two buckets: avatars and reports.
4. Optional: run npm run seed to load the demo accounts and data.

Note: schema.sql was exported from the working project and has not been tested on an empty project yet.

## Environment variables

- SUPABASE_URL: Supabase project URL
- SUPABASE_PUBLISHABLE_KEY: publishable key
- SUPABASE_SECRET_KEY: secret key, server only, never commit it
- PORT: server port, default 3000

## Scripts

- npm run dev: start with auto reload
- npm run build: compile TypeScript to dist
- npm start: run the compiled server
- npm run typecheck: type check without emitting
- npm run seed: reset and load demo data (5 employees, admin and manager)

## Endpoints

Send the access token as Authorization: Bearer TOKEN on protected routes.

Auth

- POST /auth/register
- POST /auth/login (rate limited to 10 per minute)
- POST /auth/forgot-password (rate limited to 5 per minute)
- GET /auth/me

Time entries

- POST /time-entries/clock-in
- POST /time-entries/clock-out
- GET /time-entries/current
- GET /time-entries/my
- GET /time-entries
- PATCH /time-entries/:id
- PATCH /time-entries/:id/approve

Breaks

- POST /time-entries/:id/breaks
- PATCH /breaks/:id/end
- GET /break-rules

Shifts

- GET /shifts/my
- GET /shifts
- POST /shifts
- PATCH /shifts/:id

Reports

- GET /reports/summary
- GET /reports/export

Profile

- GET /profile
- POST /profile/avatar

## Errors

Errors use this shape: { "statusCode": 400, "error": "Bad Request", "message": "..." }

## Demo accounts

See the main README at the repository root.
