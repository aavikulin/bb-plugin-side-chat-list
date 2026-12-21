# Side Chat List

Shows the current thread's active side chats in its Info panel. Select a chat to reopen its conversation in a side-panel tab. The list refreshes every 15 seconds and hides when empty. Archived and deleted chats are excluded.

Install dependencies with `npm install`, check with `npm run typecheck`, build with `bb plugin build .`, and install with `bb plugin install . --yes`.

Side chats are identified by their source thread and the built-in `side-chat` fork origin. The reopened tab uses BB's compact thread chat; the original message excerpt and the built-in “Send to main thread” action are not available in this tab.
