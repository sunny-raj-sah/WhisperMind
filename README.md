# WhisperMind Copilot

A live AI meeting assistant — mic → transcript → suggestions → chat.

## Stack

- **Next.js 14** (App Router) — React framework + API routes
- **Groq Whisper Large V3** — audio transcription
- **Groq moonshotai/kimi-k2-instruct** — suggestions + chat (streaming)
- **CSS Modules** — scoped styling, no extra libraries
- **Vercel** — deployment

🗂️ React State Flow
<p align="center">
  <img src="react_app_data_flow.svg" width="500"/>
</p>

## Local Setup

```bash
git clone <your-repo>
cd twinmind-app
npm install
npm run dev
```

Open http://localhost:3000, click **Settings**, paste your Groq API key from [console.groq.com](https://console.groq.com).

## Deploy to Vercel

```bash
npm install -g vercel
vercel
```

No environment variables needed — the API key is entered in-app by the user.

## Architecture

```
Browser (React)
  ├── TranscriptPanel  — mic capture via MediaRecorder, sends chunks to /api/transcribe
  ├── SuggestionsPanel — auto-refreshes every 30s, calls /api/suggestions
  └── ChatPanel        — streams responses from /api/chat

API Routes (Next.js)
  ├── /api/transcribe  — forwards audio blob to Groq Whisper
  ├── /api/suggestions — calls Groq 120B, returns 3-item JSON array
  └── /api/chat        — calls Groq 120B with SSE streaming, pipes to client
```

## Prompt Strategy

**Suggestions** use a structured system prompt that instructs the model to:
1. Classify the conversational moment (question just asked? claim made? topic drift?)
2. Pick suggestion types accordingly — never 3 of the same type
3. Write previews that are useful on their own (no "click for more" filler)
4. Be hyper-specific to what was just said — no generic suggestions

**Chat** uses full transcript as context with a consultant-style system prompt. Responses are streamed token-by-token for low perceived latency.

**Context windows** are configurable — defaults are 30 lines for suggestions (focused on recent), 60 lines for chat (broader context).

## Tradeoffs

- **No persistence** — all state is in React memory, intentional per spec
- **Client-side API key** — passed to Next.js API routes per request, never stored server-side
- **30s audio chunks** — balances latency vs Whisper accuracy; very short clips transcribe poorly
- **Single model for all text** — kimi-k2-instruct handles both structured JSON (suggestions) and long-form chat well
