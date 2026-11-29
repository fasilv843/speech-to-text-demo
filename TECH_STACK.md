# Tech Stack: Real-time Speech to Text (Procucev Assignment)

Scope: **speech to text only** (no text to speech). The app runs **locally without Docker**.
Deployment and hosting are out of scope for now.

## 1. What Procucev uses (researched 2026-11-29)

| Layer | What we found |
|---|---|
| Marketing site (procucev.com) | React SPA built with Vite |
| Product app (qua.procucev.com) | React on vinext (Cloudflare's Vite-based Next.js) |
| Main backend | Node.js + Express on Cloudflare Workers, REST under `/api/*` |
| AI service | Python FastAPI on Azure Container Apps |

They use React and Node/Express, and no Angular.

## 2. Final stack

| Concern | Choice | Version (npm latest, 2026-11-29) |
|---|---|---|
| Runtime | **Node.js 24 LTS** (minimum 22.13) | — |
| Frontend | **React + TypeScript**, built with Vite | react / react-dom **19.3.1**, vite **8.4.0** |
| Styling | Tailwind CSS | 4.3.5 |
| Server state | TanStack Query | 5.108.4 |
| Backend | **NestJS** (Express adapter) | @nestjs/core **12.6.3** |
| Real-time | NestJS WebSocket gateway (`@nestjs/websockets` + `@nestjs/platform-ws`) | 12.6.3 |
| Speech to text | **Gemini Live API** via `@google/genai`, with input-audio transcription | 3.6.1 |
| ORM | **TypeORM** (`@nestjs/typeorm`) with the `pg` driver | typeorm 1.1.3, @nestjs/typeorm 12.0.3, pg 8.23.1 |
| Database | **PostgreSQL on Neon**, used for local development too, so nothing to install | — |
| TypeScript | Whatever version `npm create vite` and `nest new` install (don't force TS 7) | — |

The project scaffolds with the official generators (`npm create vite@latest`, `npx @nestjs/cli new`),
so the versions above are what you'll actually get.

## 3. Running locally (no Docker)

Prerequisites:
1. **Node.js 24 LTS.** The machine currently has **v18.16.0**, which is too old: NestJS 12 needs ≥ 20,
   TypeORM and Vite 8 need ≥ 20.19, and `@google/genai` needs ≥ 22. Install Node 24 from nodejs.org
   or with `nvm-windows`.
2. A **Neon** connection string (see section 5).
3. A **Gemini API key** from Google AI Studio (aistudio.google.com → Get API key).

Layout:
```
speech-to-text-demo/
  apps/web/   React + Vite      → http://localhost:5173
  apps/api/   NestJS + TypeORM  → http://localhost:3000  (REST /api/*, WebSocket /ws/transcribe)
```

Commands, in two terminals:
```
cd apps/api && npm install && npm run start:dev
cd apps/web && npm install && npm run dev
```

`apps/api/.env` (never committed; `.env.example` is committed):
```
DATABASE_URL=postgresql://<user>:<password>@<host>.neon.tech/<db>?sslmode=require
GEMINI_API_KEY=<your key>
GEMINI_LIVE_MODEL=<current Live model id from the Gemini docs>
PORT=3000
CORS_ORIGIN=http://localhost:5173
```

`apps/web/.env`:
```
VITE_API_URL=http://localhost:3000
```

TypeORM uses **migrations** (`npm run migration:run`), not `synchronize: true`. That way the
schema is reviewable and is safe to run against Neon.

## 4. Real-time flow

```
Browser mic → AudioWorklet (PCM16, 16 kHz, ~100 ms chunks)
     → WebSocket → NestJS TranscriptionGateway
                       → Gemini Live session (input audio transcription on)
     ← partial / final transcript events ←
Stop → the final transcript is saved to Postgres → shows up in the History dashboard (CRUD)
```

The Gemini key stays on the backend, and the browser only talks to NestJS. Gemini handles mixed
Hindi + English speech.

Table `transcriptions`:
```
id uuid pk, title text, text text, language_hint text null,
duration_ms int, created_at timestamptz, updated_at timestamptz
```

REST: `GET /api/transcriptions` (list + search), `GET/PATCH/DELETE /api/transcriptions/:id`,
`POST /api/transcriptions` (manual create).

## 5. What's needed from Neon

Only the **connection string**. No API key or SDK is needed. TypeORM connects with the normal `pg` driver.

1. Sign up at neon.tech and create a project (pick an AWS Singapore or Mumbai region if offered).
2. Dashboard → **Connect** → copy the connection string (it looks like
   `postgresql://user:pass@ep-xxx.<region>.aws.neon.tech/neondb?sslmode=require`).
3. Paste it into `DATABASE_URL`.

Notes:
- Keep `sslmode=require`, because Neon only accepts SSL.
- The **pooled** string (host contains `-pooler`) is fine for the app. Use the **direct**
  (non-pooler) string to run migrations.
- On the free tier the database sleeps when idle, so the first query after a pause takes about a second.
