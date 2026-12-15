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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Data is loaded in the browser from DATA_BASE with a five-minute timestamp and cache: no-store, falling back to validated bundled /data files; never import data in components. Why: daily repository commits update the live dashboard without republishing while outages retain bundled data.
- Data files are fetched client-side with TanStack Query (not in route loaders). Why: DATA_BASE may be a relative URL, which does not resolve during SSR, and the page needs visible loading and error states.
- All derived figures and formatting live in `src/lib/dashboard.ts` and `src/lib/format.ts`, covered by `src/test/dashboard.test.ts`. Why: components stay presentational.
- Images and data are plain files in `public/images` and `public/data`. Why: the data JSON references thumbnails by those paths.
- Resolve top-content /images/ thumbnails through IMAGE_BASE and fall back once to the local path on image error. Why: newly committed thumbnails appear without republishing and failed images do not retry in a loop.

- Monthly KPI selection and content-stat fallbacks live in `src/lib/dashboard.ts`; percentage text lives in `src/lib/format.ts`. Why: month-to-date rules remain testable without embedding figures in components.
- Exclude `_mtd` metrics from the By platform tables. Why: monthly data additions must not change the existing platform sections.
