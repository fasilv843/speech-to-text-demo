# Speech to Text: real-time Hindi + English transcription

A chat-style web app, built as a test project for real-time multilingual speech to text. You speak, possibly
mixing Hindi and English. The transcript appears **live** while you talk. When you stop, you can edit it and
send it. Every message is stored in PostgreSQL with how it was created (typed, voice, or voice edited), and
Gemini replies to it. Chats are listed in a sidebar where you can create, rename and delete them.

**Live demo:** https://speech-to-text.fasilv.in

## Features

- **Real-time speech to text.** Microphone audio streams to Gemini Live (`gemini-3.5-transcribe-live`).
  - Partial and final transcripts show up while you speak, in muted read-only text.
  - Mixed Hindi/English is detected automatically.
- **Edit before sending.** After you stop the mic, the transcript becomes editable.
  - The server stores the original transcript and decides the message type: `text`, `voice`, or `voice_edited`.
- **AI chat.** Each message gets a reply from `gemini-3.5-flash-lite`, in the language mix you used.
- **Text to speech.** A speaker button on every message reads it aloud with Gemini TTS
  (`gemini-3.8-flash-lite-tts`).
  - Gemini detects the language itself, so Malayalam, Hindi, English and mixed text all work.
  - Audio is generated once and cached in Postgres, so replays are instant and use no quota.
- **CRUD on the history.**
  - Chats: create, list, rename, delete (deletes their messages too). A new chat is auto-named from its first
    message.
  - Messages: send, list, edit the last message (the reply is regenerated).

## Architecture

```
Browser (React)                                NestJS server                         Google Gemini
───────────────                                ─────────────                         ─────────────
Mic → AudioWorklet (16 kHz PCM16, 100 ms)
    → WebSocket /ws/transcribe ──── audio ───► TranscriptionGateway ── Live API ───► gemini-3.5-transcribe-live
      live transcript in composer ◄─ interim/final ─┘
Send → POST /api/chats/:id/messages ─────────► MessagesService ─► Postgres (Neon)
                                                      └─ AssistantService ─────────► gemini-3.5-flash-lite
      user message + reply ◄─────────────────────────┘
```

The Gemini API key stays on the server. The browser only talks to NestJS.

## Tech stack

| Part | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, TanStack Query, React Router, lucide-react |
| Backend | Node.js, NestJS 12 (REST plus a WebSocket gateway on `ws`), class-validator |
| Database | PostgreSQL 18 on Neon, TypeORM with migrations |
| AI | `@google/genai`: Gemini Live for transcription, Gemini Flash-Lite for replies |

## Project structure

```
client/src/
  app/              router, layout, query client
  components/       shared UI (Alert)
  features/chats/   sidebar, chat list, chat API + queries
  features/messages/conversation view, composer, message bubbles, message API + queries
  features/voice/   mic capture (AudioWorklet), transcription WebSocket, useVoiceTranscription hook
  features/speech/  speaker button + shared audio player (one message plays at a time)
  lib/              http client, helpers
  index.css         theme: every color is defined here as a token

server/src/
  chats/            chats table, CRUD endpoints
  messages/         messages table, send / edit-last / list, message-type rules
  assistant/        Gemini text replies
  transcription/    WebSocket gateway + Gemini Live stream
  speech/           text to speech (Gemini TTS) + audio cache
  gemini/           shared Gemini client
  database/         TypeORM config, CLI data source, migrations
```

## Running locally (no Docker)

**Prerequisites**
- **Node.js 24.15+ or 26.** NestJS 12, Vite 8 and `@google/genai` need a recent Node.
- A **Neon** Postgres database: copy the connection string from Dashboard → Connect.
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com) (the free tier works).

**1. Server**
```bash
cd server
npm install
cp .env.example .env          # then fill in DATABASE_URL and GEMINI_API_KEY
npm run migration:run         # creates the tables
npm run start:dev             # http://localhost:3000
```

**2. Client** (in a second terminal)
```bash
cd client
npm install
npm run dev                   # http://localhost:5173 (proxies /api and /ws to the server)
```

Open http://localhost:5173, click the mic, allow microphone access, and speak.

### Environment variables (`server/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | | Neon connection string, with `sslmode=verify-full` |
| `GEMINI_API_KEY` | yes | | Google AI Studio key |
| `GEMINI_TRANSCRIBE_MODEL` | no | `gemini-3.5-transcribe-live` | Live transcription model |
| `GEMINI_CHAT_MODEL` | no | `gemini-3.5-flash-lite` | Reply model |
| `GEMINI_TTS_MODEL` | no | `gemini-3.8-flash-lite-tts` | Text-to-speech model |
| `GEMINI_TTS_VOICE` | no | `Kore` | Prebuilt Gemini voice |
| `PORT` | no | `3000` | HTTP and WebSocket port |
| `CORS_ORIGIN` | no | `http://localhost:5173` | Allowed browser origin (also checked on the WebSocket) |

The client's `VITE_API_URL` stays empty in development (Vite proxies requests to the server). For production,
set it to `https://api.speech-to-text.fasilv.in` in the frontend host's build settings (or in a local, gitignored
`client/.env.production`).

## Database

**`chats`**: `id` (uuid v7), `name` (null until auto-named), `created_at`, `updated_at` (bumped on every
message, so the sidebar sorts by activity).

**`messages`**

| Column | Meaning |
|---|---|
| `id` | uuid v7 (time-ordered) |
| `chat_id` | FK to `chats.id`, ON DELETE CASCADE |
| `role` | `user` or `assistant` |
| `content` | the text that was sent (after edits), or the reply |
| `message_type` | `text` (typed), `voice` (transcript sent unchanged), `voice_edited` (transcript changed) |
| `voice_transcript` | original speech-to-text result, never changed; null for typed messages |
| `voice_duration_ms`, `voice_language` | recording length and detected language (voice messages only) |
| `created_at`, `updated_at` | timestamps |

**`message_speech`** is the text-to-speech cache, one row per message:
- `message_id`: PK, FK to `messages.id`, ON DELETE CASCADE.
- `content`: the text that was spoken. If you edit the message, the stored text no longer matches, so the audio
  is regenerated.
- `mime_type`, `audio` (the WAV file as `bytea`), `created_at`.

Check constraints keep the data consistent:
- `message_type` and `role` only accept the listed values.
- Voice fields are filled only for voice messages.
- Assistant messages are always `text`.

## API

| Method | Path | Description |
|---|---|---|
| GET | `/api/chats` | List chats, most recent activity first |
| POST | `/api/chats` | Create a chat (`{ name? }`) |
| GET / PATCH / DELETE | `/api/chats/:id` | Read, rename (`{ name }`), delete |
| GET | `/api/chats/:chatId/messages` | Messages, oldest first |
| POST | `/api/chats/:chatId/messages` | Send `{ content, voiceTranscript?, voiceDurationMs?, voiceLanguage? }` and get `{ userMessage, assistantMessage, replyError? }` |
| PATCH | `/api/chats/:chatId/messages/:id` | Edit the **last** user message (`{ content }`); the old reply is replaced. Any other message returns 409 |
| GET | `/api/chats/:chatId/messages/:id/speech` | The message read aloud (`audio/wav`): generated on the first request, then served from the cache. Returns 429 when the daily free TTS quota is used up |
| GET | `/api/health` | Health check |

**WebSocket `/ws/transcribe`.** Every frame is JSON `{ event, data }`.
- Client → server:
  - `start` `{ languageCodes? }`
  - `audio` (a base64 PCM16 chunk at 16 kHz, mono)
  - `stop`
- Server → client:
  - `ready`
  - `interim` `{ text }`: the current partial segment
  - `final` `{ text, languageCode? }`: a finished segment to append
  - `done`
  - `error` `{ message }`

## Tests

```bash
cd server
npm test            # unit tests: message-type rules, send/edit-last, chat naming, transcription stream timing
npm run test:e2e    # HTTP tests with stubbed DB and Gemini: routing, validation, status codes
npm run lint
```

## Limits and notes

- Recording stops automatically after 5 minutes. Gemini Live sessions are limited to 10 minutes.
- Text to speech on the Gemini free tier allows about 10 new messages per day. After that the speaker button shows
  "Daily voice limit reached"; messages already cached still play.
- Mixed Malayalam + English speech: auto language detection sometimes drops the Malayalam parts. Pure Malayalam
  works well.
- Migrations compile into `dist-migrations/` rather than `dist/`, so running them doesn't break a running
  `npm run start:dev`.
- There's no authentication yet: all chats are shared. A `user_id` column would be the next step.
- Only text is stored. Audio isn't kept.
