# DevDeck

A developer profile card. Sign in with Google, link your GitHub, LeetCode and Codeforces accounts, and share one card with your stats, projects and badges.

**Stack:** React 19 + Vite + TypeScript (`frontend/`), Node.js + Express + TypeScript (`backend/`), PostgreSQL 16, and an Expo (React Native) app for iOS and Android (`mobile/`, see [mobile/README.md](mobile/README.md)).

## Architecture

```mermaid
flowchart LR
    subgraph Clients
        web["Website<br/>React 19 + Vite<br/>(frontend/)"]
        app["Mobile app<br/>Expo / React Native<br/>(mobile/)"]
    end

    subgraph Render["Render web service (render.yaml)"]
        api["Express API<br/>/api/*"]
        static["Built website<br/>frontend/dist + OG images"]
    end

    db[("PostgreSQL on Neon<br/>profiles, stats, sessions")]
    google["Google OAuth"]
    sources["GitHub, LeetCode,<br/>Codeforces APIs"]
    ai["Gemini / Claude<br/>(resume parsing)"]

    subgraph GHA["GitHub Actions"]
        apk["android-apk.yml<br/>builds the APK"]
    end
    release["GitHub Release<br/>(APK download)"]

    web -->|"cookie session"| api
    app -->|"Bearer token"| api
    static -.->|serves| web
    api --> db
    api -->|"sign-in (web + PKCE for mobile)"| google
    api -->|"stats sync"| sources
    api --> ai
    apk -->|"v* tag or manual run"| release
    release -.->|install| app
```

- **One Render service** builds the frontend and serves it alongside the Express API, so the website and `/api` share one origin. It deploys from `main`.
- **Neon Postgres** holds all data, including login sessions (`connect-pg-simple`). Migrations in `backend/migrations` run on start.
- **Sign-in** is Google OAuth. The website uses a session cookie; the mobile app signs in through the browser with PKCE, gets a token from `/api/auth/mobile/token` and sends it as `Authorization: Bearer`.
- **Stats sync** (`backend/src/sync`) pulls from the GitHub, LeetCode and Codeforces APIs. Resume import (`backend/src/resume`) uses Gemini or Claude.
- **The Android APK** is built by GitHub Actions (`.github/workflows/android-apk.yml`) and attached to a GitHub Release. EAS builds are described in [mobile/DEPLOY.md](mobile/DEPLOY.md).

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
- `mobile/`: the iOS and Android app (Expo Router screens in `mobile/src/app`)
- `frontend/`: pages in `src/pages` (the landing page at `/` is `Landing.tsx`), the card in `src/components/CardView.tsx`, styles in `src/styles.css`

Key endpoints: `GET /api/u/:username` (public card), `PUT /api/profile`, `POST /api/profile/sync`, `GET /api/auth/google`.

## Fonts

Set `data-font` on `<html>` in `frontend/index.html`: `grotesk` (default), `serif`, or `editorial`.

## Not built yet

Editing projects and badges (the API has no endpoints for them yet), and Docker images for deployment. CI only builds the Android APK so far.

## Database on Neon

The project is linked to Neon (`neon.ts` declares what the branch needs: Postgres). `neon env pull` or `neon deploy`
writes `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to `.env.local` in the project root, which Git ignores.
While that file exists, `npm run dev` uses the Neon database instead of the one in `backend/.env`; rename it to go back.
Tests never read it. The CLI needs `neon login` once.

## Deploying (Render + Neon)

1. Create a Postgres project on Neon and copy both connection strings: pooled (`-pooler` in the host) and direct.
2. In Render, choose **New > Blueprint** and pick this repository. `render.yaml` describes the service.
3. Enter `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED` (direct), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_TOKEN` and `GEMINI_API_KEY` when asked.
4. In Google Cloud Console, add `https://<your-service>.onrender.com/api/auth/google/callback` as an authorised redirect URI.

To put the mobile app on a phone against this deployment, see [mobile/DEPLOY.md](mobile/DEPLOY.md).

`SESSION_SECRET` is generated by Render, and `CLIENT_URL` / `GOOGLE_CALLBACK_URL` default to the onrender.com address.
Set both explicitly if you use your own domain.
