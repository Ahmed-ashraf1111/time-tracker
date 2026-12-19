# Time Tracker Dashboard

Admin and manager web dashboard for reviewing time entries, planning shifts and viewing reports. Built with React 19, Vite, TypeScript and Tailwind CSS v4.

## Pages

- Dashboard: summary cards and who is clocked in now
- Time Entries: filter, correct and approve entries
- Shifts and Reports: weekly shift planner, and daily, weekly and monthly reports with CSV export

Only admin and manager accounts can sign in. Employee accounts are rejected.

## Requirements

- Node.js and npm
- The backend running (see ../backend/README.md)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create the env file from the example:

   ```bash
   copy .env.example .env
   ```

3. Set VITE_API_URL in .env to the backend URL, for example http://localhost:3000

4. Start the dev server:

   ```bash
   npm run dev
   ```

5. Open http://localhost:5173

## Scripts

- npm run dev: start the Vite dev server
- npm run build: type check and build for production
- npm run lint: run ESLint
- npm run preview: preview the production build

## Environment variables

- VITE_API_URL: base URL of the backend API
- VITE_SUPABASE_URL: Supabase project URL, used for the live clocked-in board
- VITE_SUPABASE_PUBLISHABLE_KEY: Supabase publishable key (never use the secret key here)

## Demo accounts

See the main README at the repository root.
