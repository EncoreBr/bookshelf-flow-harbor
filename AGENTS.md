<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Define all visual roles in src/styles.css and use semantic utilities; this keeps the two themes consistent without introducing extra colors.
- Keep reusable reading UI in src/components/bookshelf and its review in /componentes; / is the real-data home screen.
- Use Radix Dialog for bottom sheets; it supplies focus trapping, Escape dismissal and focus restoration.
- Expose public catalog and author reads through catalog.functions.ts with a session-free publishable client; loaders prime React Query, while live search uses non-blocking prefetch and keepPreviousData so typing never unmounts the input.
- Re-export the generated browser client from src/lib/supabase.ts rather than creating another session; shared hooks subscribe to the same catalog query keys.
- Share the app brand and fixed navigation in AppShell; keep the component review independent.

- Keep shared catalog carousels and author identity in bookshelf components, and keep search input local while URL updates debounce; this preserves keyboard access and stable typing.

- Reader routes fetch chapter and collection-story metadata, the current body and one next chapter body through public catalog server functions; full-book or collection text is never loaded at once.
- Reader preferences use authenticated server functions with the shared session and bearer middleware; anonymous sign-in failure falls back to guarded localStorage.
- Private reading data uses a hydrated session provider that owns the single anonymous-login attempt and user-keyed queries; local guest queues are claimed and drained with the resulting browser session, never during SSR.
- Reading tracking uses paragraph character offsets after fonts load; only explicit completion writes 100%, while user-scroll progress is capped at 98% to prevent accidental completion.
- Reader layout and colors are isolated from AppShell and use scoped reader tokens; chapter selection stays in validated URL search.
