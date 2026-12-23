# Architecture

`chatbot12` is a Next.js App Router chatbot application built on the Vercel AI SDK (`ai`) and Vercel AI Gateway, with Postgres persistence via Drizzle ORM, Auth.js authentication, and optional artifact editing (text, code, sheet, image).

## Entry Points & Module Boundaries

- `app/(chat)/` — Chat UI pages and `app/(chat)/api/chat/route.ts` (main streaming chat endpoint, `maxDuration = 60`).
- `app/(auth)/` — Auth.js (`next-auth`) configuration and auth routes.
- `lib/ai/` — Model registry and capability discovery (`lib/ai/models.ts`), provider routing (`lib/ai/providers.ts`), system/artifact/title prompts (`lib/ai/prompts.ts`), entitlements (`lib/ai/entitlements.ts`), title generation (`lib/ai/generate-title.ts`), and AI tools (`lib/ai/tools/`).
- `lib/db/` — Drizzle schema (`lib/db/schema.ts`), query helpers (`lib/db/queries.ts`), and migration runner (`lib/db/migrate.ts`).
- `artifacts/` & `components/` — Artifact renderers/editors and React UI components.
- `tests/` — Playwright E2E tests (`tests/e2e/`) and mock prompt/stream helpers (`tests/prompts/utils.ts`).

## Chat workspace

[The root layout](../../app/layout.tsx) sets the initial dark theme and installs the theme and session providers. [The chat layout](../../app/(chat)/layout.tsx) mounts the sidebar and persistent [chat shell](../../components/chat/shell.tsx) across `/` and `/chat/[id]`. The [active chat provider](../../hooks/use-active-chat.tsx) resolves the chat ID from the URL, fetches stored messages and configures the AI SDK transport.

The shell displays [the greeting](../../components/chat/greeting.tsx) for an empty, loaded chat and [the thread](../../components/chat/messages.tsx) once messages arrive. [The composer](../../components/chat/multimodal-input.tsx) remains mounted in both states, backed by a docked audio-reactive [SoundWave](../../components/chat/sound-wave.tsx) ribbon once a thread starts. Shared pointer/holographic spotlight tracking and pulse/burst events live in [vibe-fx.ts](../../components/chat/vibe-fx.ts) and render through [VibeBurst](../../components/chat/vibe-burst.tsx). Sending from the composer or a [prompt starter](../../components/chat/suggested-actions.tsx) updates the URL and calls the same transport. The [authentication preview](../../components/chat/preview.tsx) shows Mojo and motion controls without the composer or prompt starters.

## Representative Flow: Chat Request & Streaming

1. Client submits a chat message to `POST` in `app/(chat)/api/chat/route.ts`.
2. The route validates the request body (`app/(chat)/api/chat/schema.ts`), checks BotID (`checkBotId`), IP rate limits (`lib/ratelimit.ts`), and user session/entitlements (`auth()`).
3. Geolocation hints are extracted via `@vercel/functions` (`geolocation`) and passed as `requestHints` to `systemPrompt({ requestHints, supportsTools })` in `lib/ai/prompts.ts`, which composes `regularPrompt` (the Mojo persona, host of Mojo’s Vibe House), request origin hints, and (when `supportsTools` is true) `artifactsPrompt`.
4. `streamText` in `app/(chat)/api/chat/route.ts` streams the response using `getLanguageModel(chatModel)` with tools (`getWeather`, `createDocument`, `editDocument`, `updateDocument`, `requestSuggestions`) and persists messages/chats to Postgres via `lib/db/queries.ts`.

## Storage, Auth, External Services & Deployment

- **Database:** PostgreSQL (Neon Serverless Postgres in `README.md`), managed with Drizzle ORM (`drizzle.config.ts`, `lib/db/schema.ts`, migrations in `lib/db/migrations`).
- **Authentication:** [The proxy](../../proxy.ts) sends signed-out visitors to `/login` and returns 401 for chat APIs. Login and open registration carry a validated chat UUID across authentication. [Auth.js](../../app/(auth)/auth.ts) checks credentials and rejects legacy guest tokens using [the same rule as the proxy](../../app/(auth)/auth.config.ts). The chat layout, handlers and server actions check the session before granting access. [ChatSession](../../components/chat/chat-session.tsx) hides the mounted workspace and reloads on a session change across tabs. [Shared messages](../../app/(chat)/api/messages/route.ts) are read-only for other registered users, while private chats require ownership.
- **AI Gateway:** `lib/ai/models.ts` routes the 8 selectable chat models (`anthropic/claude-opus-5.6`, `anthropic/claude-sonnet-5.6`, `openai/gpt-6.3-astra` as default, `anthropic/claude-fable-5.2`, `google/gemini-4-carbon`, `google/gemini-4-neon`, `openai/gpt-6.2-sol`, `meta/muse-wonder-1.0`) and title generation (`moonshotai/kimi-k2.5`) through Vercel AI Gateway (`AI_GATEWAY_API_KEY` or Vercel OIDC).
- **Streams & Blobs:** `resumable-stream` with `redis` (`REDIS_URL`) and file storage via `@vercel/blob` (`BLOB_READ_WRITE_TOKEN`).
- **Deployment:** Configured for Vercel (`vercel.json`, `vercel-template.json`); `pnpm build` runs `tsx lib/db/migrate && next build`.
