# DevDeck

A developer profile card: sign in with Google, link your GitHub, LeetCode and Codeforces accounts, and share one card with your stats, projects and badges.

**Stack:** Node.js, Express (TypeScript), PostgreSQL. Frontend (React + Vite) coming next.

## Backend

```bash
cd backend
cp .env.example .env     # fill in DATABASE_URL and Google OAuth keys
npm install
npm run dev              # applies migrations on start, serves on :8080
```

Key endpoints: `GET /api/u/:username` (public card), `PUT /api/profile`, `POST /api/profile/sync`, `GET /api/auth/google`.

## Frontend

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173, proxies /api to the backend on :8080
```

Fonts are switched with `data-font` on `<html>` in `frontend/index.html`: `grotesk` (default), `serif`, or `editorial`.
