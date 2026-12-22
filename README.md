# Side Chat List

Shows the current thread's active side chats in its Info panel. Click anywhere on a row or press Enter or Space while it has focus. BB selects the existing side chat tab or opens a new one. If the panel declines the request, BB opens the thread in a split where available, or in the current view. The list refreshes every 15 seconds. Archived and deleted chats are excluded.

Install dependencies with `npm install`, check with `npm run typecheck`, build with `bb plugin build .`, and install with `bb plugin install . --yes`.

The list includes forks of the current thread created by `side-chat` and `side-chat-list`. Selecting an open built-in tab preserves its original message excerpt and “Send to main thread” action. Tabs opened by this plugin use BB's compact thread chat without those features.
