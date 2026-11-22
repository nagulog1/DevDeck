# DevDeck

A developer profile card. Sign in with Google, link your GitHub, LeetCode and Codeforces accounts, and share one card with your stats, projects and badges.

**Stack:** React 19 + Vite + TypeScript (`frontend/`), Node.js + Express + TypeScript (`backend/`), PostgreSQL 16.

## Run it locally

You need Node 20+ and either Docker or a local PostgreSQL 16.

1. **Database.** Start Postgres with Docker (creates a `scard` database):
   ```bash
   docker compose up -d
   ```
   Without Docker, create a database yourself: `createdb scard`, and set `DATABASE_URL` in the next step.
2. **Backend config.**
   ```bash
   cp backend/.env.example backend/.env
   ```
   Fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (see below). Optionally set `GITHUB_TOKEN` to raise GitHub API rate limits.
3. **Install and start both apps.**
   ```bash
   npm install            # installs the root helper (concurrently)
   npm run install:all    # installs backend and frontend
   npm run dev            # API on :8080, web on http://localhost:5173
   ```
   The backend applies database migrations automatically on start.

Open http://localhost:5173.

### Google sign-in (required to log in)

1. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), create an OAuth client ID (type: Web application).
2. Add this authorized redirect URI: `http://localhost:8080/api/auth/google/callback`
3. Put the client ID and secret into `backend/.env`.

Without these keys the server still starts, but Google login is disabled, so you cannot sign in. The public card page `/u/<username>` works without login once a profile exists.

### Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Backend and frontend together |
| `npm run build` | Type-check and build both |
| `npm test` | Backend tests (needs the database running) |

## Project layout

- `backend/`: Express API, SQL migrations in `backend/migrations`, stats sync in `backend/src/sync`
- `frontend/`: pages in `src/pages`, the card in `src/components/CardView.tsx`, styles in `src/styles.css`

Key endpoints: `GET /api/u/:username` (public card), `PUT /api/profile`, `POST /api/profile/sync`, `GET /api/auth/google`, `GET /api/community`, `GET /api/check/:platform/:id`, `POST /api/projects/import-github`, plus `/api/projects` and `/api/badges` (create, list, delete; projects also update).

## Features

Google login, profile and linked accounts (with a found / not found check), GitHub / LeetCode / Codeforces stats sync, an activity heat map (GitHub and LeetCode), project showcase with GitHub import, badges, a community directory, a light / dark / system theme, and PNG export of the card.

For a full-year GitHub heat map set `GITHUB_TOKEN` in `backend/.env`. Without it only about the last 90 days of public activity show.

## Fonts

Set `data-font` on `<html>` in `frontend/index.html`: `grotesk` (default), `serif`, or `editorial`.

## Not built yet

Docker images for deployment, and CI.
