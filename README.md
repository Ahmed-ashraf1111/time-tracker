# Time Tracker

Work shift tracking system with three parts:

- mobile: employee app (Expo, React Native) for clocking in and out and managing breaks
- backend: REST API (Fastify, TypeScript, Supabase)
- dashboard: admin and manager web dashboard (React, Vite)

Each folder has its own README with setup steps and a .env.example.

## Quick start

1. Backend: follow backend/README.md, then load the demo data:

   cd backend
   npm run seed

2. Dashboard: follow dashboard/README.md and open http://localhost:5173
3. Mobile: follow mobile/README.md and scan the QR code with Expo Go

## Demo accounts

Admin and manager (dashboard):

- admin@example.com / Admin@12345
- manager@example.com / Manager@12345

Employees (mobile), all with the password Employee@12345:

- sara@example.com
- omar@example.com
- mona@example.com
- youssef@example.com
- nour@example.com

Running npm run seed in the backend resets the demo accounts and their data.

## Videos

- Walkthrough: https://drive.google.com/file/d/1-dGF5yligv6ZiXiW7VX2B_vB-td21vf2/view?usp=sharing
- Strength Showcase: https://drive.google.com/file/d/1VjrOj8s1pLvv5WhI-iD0dyAE4CMVSYrz/view?usp=drive_link
