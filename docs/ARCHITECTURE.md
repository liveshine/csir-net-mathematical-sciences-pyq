# Architecture notes

## First milestone

The React application loads `public/data/CSIR-MS-2011-JUNE-MASTER.json` via a static request and resolves asset metadata by `asset_id`. PNG files are stored in `public/assets/`. Attempt state is stored in browser `localStorage` under a paper-specific key.

## Planned production architecture

- Frontend: React/Vite; static assets served by the web host.
- Backend: server-side API for paper catalogue, paper versions, user attempts and admin review.
- Database: PostgreSQL/Supabase using the SQL artifacts in `database/` as the starting point.
- Storage: object storage for future source scans and extracted images; preserve exact asset IDs/filenames.
- Auth: optional user sign-in for syncing attempts across devices. Do not require auth for the initial practice-only preview.

Never expose PostgreSQL credentials or Supabase service-role keys in browser code. Use server-side environment variables and a restricted API.
