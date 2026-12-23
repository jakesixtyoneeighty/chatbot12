# Lessons Learned

## Slash commands in a centered composer

At 375 × 630 the full-height menu above the composer clipped the first command against the scrollable workspace. [The workspace rules](../../app/studio.css) limit the list to the available space and [the command menu](../../components/chat/slash-commands.tsx) scrolls the selected item into view on keyboard movement. [The small-screen Playwright check](../../tests/e2e/chat.test.ts) verifies both ends of the list.

## Mobile hydration

A phone-width first load produced a React hydration error for the empty artifact pane. The server emitted a placeholder while the client already knew the window was narrow and returned nothing. [The artifact pane](../../components/chat/artifact.tsx) defers window measurement through `useWindowSize({ initializeWithValue: false })` so first renders agree. Check browser errors on a fresh mobile load as well as resizing an open page.
