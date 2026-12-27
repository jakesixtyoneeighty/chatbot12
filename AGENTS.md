# AGENTS.md

Next.js 16 + AI SDK (`ai` v7) chatbot application (`chatbot12`) using Vercel AI Gateway, Neon/Postgres with Drizzle ORM, Auth.js (`next-auth`), Vercel Blob, and Redis-backed resumable streams.

## Quick Links

- [Architecture Guide](docs/agents/architecture.md) — Entry points, chat streaming flow, model routing, storage, and deployment.
- [Code Style & Conventions](docs/agents/code-style.md) — Ultracite/Biome formatting and linting rules, representative files, and testing patterns.
- [Lessons Learned](docs/agents/lessons-learned.md) — Verified findings from actual work in this repository.

## Verified Commands

Run all commands from the repository root with `pnpm` (`pnpm@12.17.0` in `package.json`):

- `pnpm check` — Run Ultracite/Biome lint & format checks (also run in CI via `.github/workflows/lint.yml`).
- `pnpm fix` — Auto-fix formatting and lint issues via Ultracite (also configured in `lint-staged`).
- `pnpm dev` — Start local Next.js dev server (`next dev --turbo`).
- `pnpm build` — Run Drizzle migrations (`tsx lib/db/migrate`) and build Next.js (`next build`).
- `pnpm db:migrate` — Apply database migrations (`npx tsx lib/db/migrate.ts`).
- `pnpm test` — Run Playwright E2E tests (`export PLAYWRIGHT=True && pnpm exec playwright test`, creates test accounts, so use a disposable migrated test database, the same `AUTH_SECRET` in Playwright and the app, and Playwright Chromium. The config starts a fresh dev server on `PORT` and a local Blob fixture on the next port. Both ports must be free).

## Chat tools

Every selectable model must support tool calling. Keep the [shared tools](lib/ai/tools/basic.ts) and session-bound document tools available across model changes. [The tool tests](tests/e2e/tools.test.ts) exercise each selection with a mock Gateway response.

On Vercel, [model routing](lib/ai/providers.ts) uses the deployment’s OIDC identity for chat and titles. Keep the [failure tests](tests/e2e/chat-failure.test.ts) passing when changing streaming. HTTP 200 alone does not establish that the model replied.

Keep Remix in the [chat request](app/(chat)/api/chat/route.ts) so validation precedes any history changes. The [edit tests](tests/e2e/message-edit.test.ts) cover rejected sends, retries and saved history.

## Attachments

Use a private Blob store with [the configured environment variables](.env.example). Keep [formats and limits](lib/attachments.ts) consistent from the picker to model input. Store stable app paths only. [Attachment tests](tests/e2e/attachments.test.ts) use local Blob and model fixtures.

## UI orientation

Start in [ChatShell](components/chat/shell.tsx) for chat layout and [studio.css](app/studio.css) for the Mojo’s Vibe House interface (brand name, copy voice: Backstage/On Air sessions, Session Vault history, “New vibe”). The route pages render through the persistent chat layout. Keep the composer mounted when the greeting gives way to a thread. Check both themes, reduced motion and compact widths.

Chat pages and APIs require a registered session, including shared links. Keep checks in the [request proxy](proxy.ts) and in server code via [Auth.js](app/(auth)/auth.ts).

The sidebar account menu opens [Your profile](components/chat/profile-dialog.tsx). Keep [profile reads and writes](app/(chat)/api/profile/route.ts) scoped to the session. Only the main chat prompt receives saved answers. Apply [the profile migration](lib/db/migrations/0001_user_profile.sql) through the normal migration runner.

## Constraints Before Editing

- Preserve existing formatting and lint compliance: `biome.jsonc` extends `ultracite/biome/core`, `ultracite/biome/next`, and `ultracite/biome/react`. See `.cursor/rules/ultracite.mdc` for the full Ultracite rule set.
- Do not edit or commit `.env` / `.env.local` secrets. Use `.env.example` as reference.
- Keep `components/ui`, `components/ai-elements`, `components/elements`, `lib/utils.ts`, and `hooks/use-mobile.ts` aligned with upstream/excluded Biome rules in `biome.jsonc`.
