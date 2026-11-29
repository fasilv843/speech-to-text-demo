# Tech Stack: Real-time Speech to Text (Procucev Assignment)

Setup, API and database details are in [README.md](README.md). This file records why the stack was chosen.

## 1. What Procucev uses (researched 2026-11-29)

| Layer | What we found |
|---|---|
| Marketing site (procucev.com) | React SPA built with Vite |
| Product app (qua.procucev.com) | React on vinext (Cloudflare's Vite-based Next.js) |
| Main backend | Node.js + Express on Cloudflare Workers, REST under `/api/*` |
| AI service | Python FastAPI on Azure Container Apps |

They use React and Node/Express, and no Angular. This project matches that: React + Vite on the frontend, and
NestJS, which runs on Express by default, on the backend.

## 2. Final stack

| Concern | Choice | Version |
|---|---|---|
| Runtime | Node.js 26 (24.15+ also works) | — |
| Frontend | React + TypeScript, built with Vite | react 19.3, vite 8.4 |
| Styling | Tailwind CSS, with all colors as theme tokens in `client/src/index.css` | 4.3 |
| Server state / routing | TanStack Query, React Router | 5.108, 8.5 |
| Icons | lucide-react | — |
| Backend | NestJS (Express adapter) | 12.6 |
| Real-time | NestJS WebSocket gateway (`@nestjs/platform-ws`) | 12.6 |
| Speech to text | Gemini Live API, model `gemini-3.5-transcribe-live`, via `@google/genai` | 3.6 |
| Chat replies | Gemini `gemini-3.5-flash-lite`, via `@google/genai` | 3.6 |
| ORM | TypeORM (`@nestjs/typeorm`) with the `pg` driver, schema through migrations | typeorm 1.1 |
| Database | PostgreSQL 18 on Neon, also used for local development (no Docker) | — |

## 3. Why these choices

- **`gemini-3.5-transcribe-live` instead of `gemini-3.1-flash-live-preview`.** The assignment mentions Gemini
  Live 3.1. Google now marks that model as legacy, and it's conversational, so it would generate replies we'd
  throw away. The transcribe model is a dedicated, low-latency speech-to-text Live model on the free tier. It
  auto-detects mixed Hindi and English and streams partial and final text. The model ID is a setting
  (`GEMINI_TRANSCRIBE_MODEL`).
- **Audio goes through the server, not browser → Gemini directly.** This keeps the API key server-side and
  gives one place to validate input.
- **AudioWorklet capture.** The browser downsamples to 16 kHz PCM16 itself, because Firefox can't resample a
  live mic stream, and sends 100 ms chunks.
- **`@google/genai` `apiVersion: 'v1beta'`.** SDK 3.6 defaults to `v1`, which does not serve the Live API.
- **uuid v7 primary keys.** Built into Postgres 18 (`uuidv7()`). They're time-ordered, so inserts don't fragment
  the index.

## 4. Neon notes

- Only the connection string is needed: no API key or SDK.
- Use `sslmode=verify-full`. The `pg` driver warns that `require` will change meaning in its next major version.
- On the free tier the database sleeps when idle, so the first query after a pause takes about a second.
