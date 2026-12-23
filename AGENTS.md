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
- `pnpm test` — Run Playwright E2E tests (`export PLAYWRIGHT=True && pnpm exec playwright test`, requires a migrated test database, auth configuration and Playwright Chromium. The config starts or reuses a dev server on `PORT`).

## UI orientation

Start in [ChatShell](components/chat/shell.tsx) for chat layout and [studio.css](app/studio.css) for the Mojo’s Vibe House interface (brand name, copy voice: Backstage/On Air sessions, Session Vault history, “New vibe”). The route pages render through the persistent chat layout. Keep the composer mounted when the greeting gives way to a thread. Check both themes, reduced motion and compact widths.

## Constraints Before Editing

- Preserve existing formatting and lint compliance: `biome.jsonc` extends `ultracite/biome/core`, `ultracite/biome/next`, and `ultracite/biome/react`. See `.cursor/rules/ultracite.mdc` for the full Ultracite rule set.
- Do not edit or commit `.env` / `.env.local` secrets. Use `.env.example` as reference.
- Keep `components/ui`, `components/ai-elements`, `components/elements`, `lib/utils.ts`, and `hooks/use-mobile.ts` aligned with upstream/excluded Biome rules in `biome.jsonc`.
