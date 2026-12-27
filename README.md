# Krikbuzz Live

> **Your Match. Your Moment. Live.**

An AI-powered real-time cricket match centre built for the **India AI Open Hackathon**.

---

## Architecture Overview

```text
React + Vite Frontend (Tailwind, React Router, Axios)
   ├── REST (HttpOnly JWT Cookie / CORS) ──► Express.js Backend (Node.js)
   │                                           ├── MongoDB Atlas (Mongoose)
   │                                           ├── Demo Match Simulator (T20 lifecycle)
   │                                           ├── OpenAI API (optional; safe fallback)
   └── Native WebSocket (/ws) ◄────────────────┴── ws Server (broadcast + replay + dedup)
```

---

## Features

- **Authentication & Authorization**: `FAN` / `ADMIN` roles, `bcryptjs` password hashing, JWT in HttpOnly cookies, protected routes, role-based middleware.
- **Live Match Centre**: Real-time scoreboard, overs, wickets, run rate, extras, recent balls ribbon, and live ball-by-ball timeline.
- **Native WebSocket Streaming (`ws`)**: Per-match subscriptions, exponential-backoff reconnect, `since` sequence replay, and strict duplicate prevention.
- **Over Predictions & Leaderboard**: `0–5`, `6–10`, `11+` run buckets, atomic locking on over start, exact (`+10`) / adjacent (`+3`) scoring, idempotent updates, deterministic leaderboard.
- **Real-Time Fan Chat with AI Moderation**: MongoDB persistence, server-side 5 msg / 10s rate limit (`429`), AI moderation (`422`) with prompt-injection-safe fallback.
- **AI Commentary & Ask the Match**: Async ball-by-ball commentary (never blocks live broadcast) and match Q&A grounded strictly in MongoDB data.

---

## API Documentation

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Returns exact `{"status":"ok"}` |
| `POST` | `/api/auth/signup` | Public | Register a new `FAN` account |
| `POST` | `/api/auth/login` | Public | Sign in and set HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | JWT | Restore current user session |
| `GET` | `/api/admin/status` | ADMIN | Admin-only status endpoint |
| `GET` | `/api/matches` | Public | List available matches |
| `GET` | `/api/matches/:matchId` | Public | Match metadata & innings summary |
| `GET` | `/api/matches/:matchId/balls?since=0` | Public | Deliveries with `sequenceId > since` |
| `POST` | `/api/matches/:matchId/ask` | JWT | Ask the Match AI assistant |
| `POST` | `/api/predictions` | JWT | Submit/edit prediction for an open over |
| `GET` | `/api/predictions/:matchId` | Public | Predictions for a match |
| `GET` | `/api/predictions/:matchId/me` | JWT | Current user's predictions |
| `GET` | `/api/leaderboard/:matchId` | Public | Ranked match leaderboard |
| `GET` | `/api/chat/:matchId` | Public | Recent approved fan chat messages |
| `POST` | `/api/chat/:matchId` | JWT | Send moderated chat message (`422` / `429`) |

**WebSocket Endpoint**: `ws://<host>/ws?matchId=demo&since=0`  
Events: `connected`, `ball_event`, `replay_complete`, `prediction_submitted`, `prediction_locked`, `over_scored`, `leaderboard_updated`, `chat_message`, `commentary_added`.

---

## Environment Variables

### Backend (`backend/.env`)
```env
PORT=5055
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_strong_secret_here
CLIENT_URL=http://localhost:5173
NODE_ENV=development
ENABLE_DEMO_SIMULATOR=true
DEMO_INTERVAL_MS=3000
OPENAI_API_KEY=optional_openai_api_key
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:5055/api
```

---

## Local Commands

```bash
# Install all dependencies
npm run install:all

# Start backend + frontend together
npm run dev

# Or separately
npm run dev:backend
npm run dev:frontend

# Seed / reset dev demo match (refuses to run in production)
npm --prefix backend run seed:demo
npm --prefix backend run reset:demo

# Run all backend tests (33 tests)
npm --prefix backend test

# Build frontend for production
npm run build
```

---

## Recommended Deployment

- **Frontend (Vercel / Netlify)**:
  - Root directory: `frontend`, build command: `npm run build`, output: `dist`.
  - Set `VITE_API_BASE_URL=https://<your-backend-domain>/api`.
- **Backend (Render / Railway / Fly.io)**:
  - Root directory: `backend`, start command: `npm start`.
  - Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://<your-frontend-domain>`, `ENABLE_DEMO_SIMULATOR=true`, `DEMO_INTERVAL_MS=3000`, and optional `OPENAI_API_KEY`.
  - Ensure WebSocket upgrades (`/ws`) are enabled (supported by default on Render, Railway, and Fly.io).
