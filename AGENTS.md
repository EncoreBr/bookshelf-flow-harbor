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
- Expose public catalog reads through catalog.functions.ts with a session-free publishable client, and prime React Query from route loaders; this supports SSR without privileged access.
- Re-export the generated browser client from src/lib/supabase.ts rather than creating another session; shared hooks subscribe to the same catalog query keys.
- Share the app brand and fixed navigation in AppShell; keep the component review independent.
