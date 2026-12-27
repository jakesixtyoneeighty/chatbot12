# Lessons Learned

## Remix after an hourly limit

After a 429, the AI SDK left an unsaved user turn visible. Remix tried to delete that turn and threw `Message not found`. Editing a saved turn could also erase later replies before the server rejected the replacement. [ChatShell](../../components/chat/shell.tsx) restores the thread and draft on a rejected request. Keep [the edit transaction](../../lib/db/queries.ts) after request checks and distinguish a rejection from a stream failure after the user turn was saved. [Regression tests](../../tests/e2e/message-edit.test.ts) cover both retries and stale edit targets.

## Private Blob uploads

Image uploads failed when the old public upload handler required a read-write token but the connected private store supplied a store ID and OIDC. Use [presigned client uploads](../../app/(chat)/api/files/upload/route.ts) and [fresh read URLs](../../lib/ai/attachments.ts). Passing a private object URL directly to a model would require credentials it does not have. The [attachment regression tests](../../tests/e2e/attachments.test.ts) check that a signed URL reaches the mock model and that an image can be sent without appending an empty text part.

## Empty replies after HTTP 200

A production request saved an assistant turn with zero parts. The AI SDK can call the stream completion handler with an empty message after a provider error, and title data or step markers alone can make the parts array nonempty. [The chat route](../../app/(chat)/api/chat/route.ts) sends titles as transient events, maps model errors before the SDK masks them, and filters empty assistant turns. [The regression tests](../../tests/e2e/chat-failure.test.ts) check recovery after both an upstream rejection and a clean empty stream.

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
