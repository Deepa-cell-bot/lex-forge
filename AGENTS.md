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

## LexForge rules
- Domain logic lives in src/lib/lexforge as pure functions (verifier, conflicts, pipeline, architecture, rights, amendment); UI only renders results — keeps rules testable in src/test/lexforge.test.ts.
- Frontend only: state persists in localStorage via LexForgeProvider (store.tsx), read after hydration — brief forbids a backend.
- Every quote must pass verifyClause (exact substring + existing id) before it supports a finding — no fabricated citations.
- Architecture drafts come from fixed templates; conflicts touching a mandatory right never get a workaround — rights must not be weakened.
- Keep the fictional demo feature beside the sample corpus and load it into the Analyze draft without running analysis; this keeps demo inputs testable and preserves explicit submission.
- Sample loading validates fresh corpus data and exact quotes before updating the root LexForgeProvider; feedback is shared and storage failures must not discard in-memory state or crash navigation.
