# Code Style & Conventions

## Formatter & Linter

- **Toolchain:** Biome (`@biomejs/biome` 2.5.2) configured through Ultracite (`ultracite` 7.8.4) in `biome.jsonc`.
- **Indentation:** 2 spaces (`indentStyle: "space"`, `indentWidth: 2`).
- **Excluded paths in `biome.jsonc`:** `components/ai-elements`, `components/elements`, `components/ui`, `lib/utils.ts`, `hooks/use-mobile.ts`.
- **Checks:** Run `pnpm check` before finishing edits; `pnpm fix` auto-formats and applies safe fixes (also wired to `husky` + `lint-staged` in `package.json`).
- **Additional project rules:** `.cursor/rules/ultracite.mdc` documents the full Ultracite conventions.

## Representative Implementation & Test

- **Prompt & AI config:** `lib/ai/prompts.ts` exports `regularPrompt`, `artifactsPrompt`, `systemPrompt`, `codePrompt`, `sheetPrompt`, `updateDocumentPrompt`, and `titlePrompt` as plain TypeScript template strings and typed helpers.
- **API route:** `app/(chat)/api/chat/route.ts` demonstrates request validation (`zod`), auth/entitlement checks, `ChatbotError` (`lib/errors.ts`), and `streamText` wiring.
- **E2E tests:** `tests/e2e/chat.test.ts` (Playwright) tests UI interactions using `data-testid` selectors (`multimodal-input`, `send-button`, `stop-button`, `suggested-actions`).
- **Access tests:** Import `test` and `expect` from [the authenticated fixtures](../../tests/fixtures.ts) for workspace tests. Each worker registers a disposable account per spec file and reuses its browser state in isolated contexts to keep the hourly chat quota separate. Use plain Playwright for [signed-out flows](../../tests/e2e/auth.test.ts).
- **Mock streams:** In Playwright mode [the provider](../../lib/ai/providers.ts) maps the curated model IDs to the chat fixture and uses a separate title fixture from [models.mock.ts](../../lib/ai/models.mock.ts). Check the expected reply text in [the chat API test](../../tests/e2e/api.test.ts) since the loading state also renders an assistant message.
- For [Remix and retry tests](../../tests/e2e/message-edit.test.ts), reject one chat request and check both the composer and saved messages. The AI SDK updates the thread before the server accepts a request.

## Chat UI

- Keep semantic light and dark tokens in [globals.css](../../app/globals.css) and workspace styles in [studio.css](../../app/studio.css). Use the chat container width for compact controls because the sidebar and document editor can reduce the space available independently of viewport width.
- Reuse the reactive [Mojo artwork and signal](../../components/chat/mojo.tsx) (`MojoMood`: `idle`, `typing`, `thinking`, `streaming`, `error`), [vibe-fx.ts](../../components/chat/vibe-fx.ts) (`useStudioFX`, `emitWavePulse`, `triggerVibeBurstFromElement`), [VibeBurst](../../components/chat/vibe-burst.tsx), and the existing UI primitives. [SoundWave](../../components/chat/sound-wave.tsx) (`stage` and docked `dock` variants) handles resizing, motion preferences and frame cleanup. New ambient effects should respect the same pause and reduced-motion states.
- Keep keyboard and mobile checks in [the chat tests](../../tests/e2e/chat.test.ts). Use role and accessible name for new controls and retain existing test IDs. When renaming user-facing copy, update the matching assertions in `tests/e2e/` and watch for string-keyed logic (for example `isActive` in [artifact-actions.tsx](../../components/chat/artifact-actions.tsx) matches the action description “Inspect diff”).

## Where New Code Belongs

- System/persona or tool prompt changes belong in `lib/ai/prompts.ts` (consumed by `app/(chat)/api/chat/route.ts` and `lib/ai/generate-title.ts`).
- Model definitions and capability lookups belong in `lib/ai/models.ts`. Check Gateway input modalities when changing the fallback for selectable models.
- Add attachment formats to [the shared list](../../lib/attachments.ts) and check [model conversion](../../lib/ai/attachments.ts). Use AI SDK `filename` for user parts. [The browser tests](../../tests/e2e/attachments.test.ts) exercise the real SDK against [the local Blob fixture](../../tests/blob-server.mjs) and stub preview bytes after checking the redirect.
- Register stateless chat tools in [basic.ts](../../lib/ai/tools/basic.ts). [ChatTools](../../lib/types.ts) infers their UI types. Keep tools requiring a session or stream writer in the chat route. Handle results and failures in [message.tsx](../../components/chat/message.tsx). Update [the mock stream](../../lib/ai/models.mock.ts) and [tool tests](../../tests/e2e/tools.test.ts) when the tool contract changes.
- Database schema and queries belong in `lib/db/schema.ts` and `lib/db/queries.ts`.
- For profile fields, share [validation and length limits](../../lib/profile.ts) between the [dialog](../../components/chat/profile-dialog.tsx) and [API](../../app/(chat)/api/profile/route.ts). Extend the [profile tests](../../tests/e2e/profile.test.ts) to check the prompt boundary and saved state. The mock provider reports whether the test profile arrived without echoing the profile into chat.
- For stream errors, use [safe messages and status-only diagnostics](../../lib/ai/gateway-error.ts) at the model stream conversion boundary. Avoid logging raw provider errors, which may include prompts. Check both empty and rejected streams in [the failure tests](../../tests/e2e/chat-failure.test.ts).
- Error types should reuse `ChatbotError` in `lib/errors.ts`.
