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

## Optional profiles

The [sidebar account menu](../../components/chat/sidebar-user-nav.tsx) opens the [profile dialog](../../components/chat/profile-dialog.tsx). It loads the current answers on open. [GET and PUT /api/profile](../../app/(chat)/api/profile/route.ts) derive the account from Auth.js. PUT replaces the full profile after [validation](../../lib/profile.ts). [The queries](../../lib/db/queries.ts) store nonblank answers as JSON in [UserProfile](../../lib/db/migrations/0001_user_profile.sql), keyed by user ID. Saving empty answers deletes the row. Clearing chat history leaves the profile intact.

On each authorized message the [chat route](../../app/(chat)/api/chat/route.ts) reads that account’s profile alongside model capability discovery. [The main prompt](../../lib/ai/prompts.ts) includes populated answers as untrusted JSON for the selected model. Missing profiles and failed lookups leave the prompt unchanged. The route disables AI SDK input recording for personalized requests. Profile data stays out of title generation and stored message inputs. Generated replies can still reference it, including in shared chats.

## Representative Flow: Chat Request & Streaming

1. Client submits a chat message to `POST` in `app/(chat)/api/chat/route.ts`.
2. The route validates the request body (`app/(chat)/api/chat/schema.ts`), BotID and session. The [account limit](../../lib/ai/entitlements.ts) counts 100 saved user messages across chats in the preceding hour. In production, the [IP limit](../../lib/ratelimit.ts) allows 200 requests per hour when the IP is available and Redis is ready.
3. [The chat route](../../app/(chat)/api/chat/route.ts) passes geolocation hints to [systemPrompt](../../lib/ai/prompts.ts), which adds the UTC date, search and citation guidance, and artifact rules to Mojo’s persona. [Model capabilities](../../lib/ai/models.ts) control reasoning display and image, file and video inputs. Every selectable model gets the same tools even if the metadata request fails.
4. `streamText` sends [the shared tools](../../lib/ai/tools/basic.ts) and the session-bound document tools (`createDocument`, `editDocument`, `updateDocument`, `requestSuggestions`) to the selected model. Arithmetic and local time run on the server. Weather uses Open-Meteo. [Perplexity Search](https://vercel.com/ai-gateway/models/perplexity/search) runs through AI Gateway with the existing Gateway credentials and incurs search usage charges. Search defaults are five results and 3,500 total tokens.
5. The chat route excludes [empty assistant turns](../../lib/ai/reply.ts) from model context and storage. It persists message parts via [the database queries](../../lib/db/queries.ts). [The message renderer](../../components/chat/message.tsx) displays tool progress and results, including [expandable web sources](../../components/chat/web-search.tsx) on streamed and reloaded messages.

## Editing a turn

For Remix, [the composer](../../components/chat/multimodal-input.tsx) passes the original user message ID to the AI SDK. [The transport](../../hooks/use-active-chat.tsx) marks the replacement as an edit. [The route](../../app/(chat)/api/chat/route.ts) checks ownership and the target, then builds model input from the earlier turns and the replacement. After attachment and input validation, [replaceUserMessage](../../lib/db/queries.ts) updates the original row and removes the later messages and their votes in one transaction. The new reply is saved when streaming finishes.

## Chat attachments

[The composer upload hook](../../components/chat/use-attachments.ts) handles selection, pasting and dropping. [The upload handler](../../app/(chat)/api/files/upload/route.ts) checks the session, model and path before issuing a short-lived upload grant for one file. The browser uploads directly to private Blob storage. [The preview route](../../app/(chat)/api/files/[chatId]/[key]/route.ts) checks ownership or shared-message membership before redirecting to a signed read URL.

[The chat route](../../app/(chat)/api/chat/route.ts) validates new attachments before writing chat history. [Model input preparation](../../lib/ai/attachments.ts) verifies metadata, issues fresh signed links for media and PDFs, and decodes small UTF-8 documents into user text. It substitutes a marker for inaccessible or incompatible attachments on older turns. Saved parts contain the app path and original filename. Signed links and extracted text stay out of message storage and input telemetry.

## Storage, Auth, External Services & Deployment

- **Database:** PostgreSQL (Neon Serverless Postgres in `README.md`), managed with Drizzle ORM (`drizzle.config.ts`, `lib/db/schema.ts`, migrations in `lib/db/migrations`).
- **Authentication:** [The proxy](../../proxy.ts) sends signed-out visitors to `/login` and returns 401 for chat APIs. Login and open registration carry a validated chat UUID across authentication. [Auth.js](../../app/(auth)/auth.ts) checks credentials and rejects legacy guest tokens using [the same rule as the proxy](../../app/(auth)/auth.config.ts). The chat layout, handlers and server actions check the session before granting access. [ChatSession](../../components/chat/chat-session.tsx) hides the mounted workspace and reloads on a session change across tabs. [Shared messages](../../app/(chat)/api/messages/route.ts) are read-only for other registered users, while private chats require ownership.
- **AI Gateway:** `lib/ai/models.ts` routes the 8 selectable chat models (`anthropic/claude-opus-5.6`, `anthropic/claude-sonnet-5.6`, `openai/gpt-6.3-astra` as default, `anthropic/claude-fable-5.2`, `google/gemini-4-carbon`, `google/gemini-4-neon`, `openai/gpt-6.2-sol`, `meta/muse-wonder-1.0`) and title generation (`moonshotai/kimi-k2.5`) through Vercel AI Gateway. [The provider](../../lib/ai/providers.ts) selects OIDC on Vercel (`VERCEL=1`) even when a static key exists. Other hosts retain SDK credential discovery, including `AI_GATEWAY_API_KEY`.
- **Streams & Blobs:** `resumable-stream` with `redis` (`REDIS_URL`) and private file storage via `@vercel/blob`. The connected store supplies `BLOB_STORE_ID` for OIDC and `BLOB_WEBHOOK_PUBLIC_KEY` for the presigned upload handler. A read-write token can supply Blob credentials outside Vercel.
- **Deployment:** Configured for Vercel (`vercel.json`, `vercel-template.json`); `pnpm build` runs `tsx lib/db/migrate && next build`.
