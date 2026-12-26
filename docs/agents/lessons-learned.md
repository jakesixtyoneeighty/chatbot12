# Lessons Learned

## Compact profile dialog

At 320px wide the profile form’s minimum width clipped the Save button. [The dialog styles](../../app/studio.css) let the grid column shrink and reduce button padding at compact widths. Keep the questions scrollable independently of the footer. [The mobile profile test](../../tests/e2e/profile.test.ts) checks that the entire button stays visible after editing the bio.

## Slash commands in a centered composer

At 375 × 630 the full-height menu above the composer clipped the first command against the scrollable workspace. [The workspace rules](../../app/studio.css) limit the list to the available space and [the command menu](../../components/chat/slash-commands.tsx) scrolls the selected item into view on keyboard movement. [The small-screen Playwright check](../../tests/e2e/chat.test.ts) verifies both ends of the list.

## Mobile hydration

A phone-width first load produced a React hydration error for the empty artifact pane. The server emitted a placeholder while the client already knew the window was narrow and returned nothing. [The artifact pane](../../components/chat/artifact.tsx) defers window measurement through `useWindowSize({ initializeWithValue: false })` so first renders agree. Check browser errors on a fresh mobile load as well as resizing an open page.

## Legacy guest sessions

The former guest creation query inserted a generated username and password without setting `User.isAnonymous`. That column defaults to false in [the schema](../../lib/db/schema.ts). Checking the column alone would miss those accounts and previously issued session cookies. Keep [credential checks](../../app/(auth)/auth.ts) and the [shared registered-token check](../../app/(auth)/auth.config.ts) in sync. [The auth tests](../../tests/e2e/auth.test.ts) exercise a signed legacy cookie against the chat page, history API and session endpoint.

## Tool availability during capability discovery

An endpoint reporting reasoning without tool metadata used to make the chat route send an empty tool list. Failed discovery also suppressed the artifact instructions. Keep tool availability independent of [metadata discovery](../../lib/ai/models.ts) and pass the full tool registry to [the chat stream](../../app/(chat)/api/chat/route.ts). [The model selection tests](../../tests/e2e/tools.test.ts) check the tools received by the mock provider.
