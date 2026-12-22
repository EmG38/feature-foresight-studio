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

<!-- AGENT-MEMORY:BEGIN -->
- Keep Crew Match's context and consumer hook in a non-component module, separate from its refreshable provider; this preserves context identity during live updates. Mount the provider once above the root Outlet so Crew Match and Zones share in-memory state across navigation.
- Keep zone display metadata separate from Crew Match candidate groups; derive overview counts from shared groups and moved candidates so empty zones remain visible without seeding extra applicants. A zone-filtered queue must stay empty when no group matches, never fall back to the full queue.
- Matching weights use a shared pure proportional allocator with largest-remainder integer rounding and pinned-factor reservations; one linked bar and number inputs share it so every change totals 100. Capture one Undo snapshot per drag gesture, and keep Save enabled because validity is guaranteed.
- Render scoring badges and score icons through shared AutoScoredBadge/ScoringSpark components, with effects scoped in global semantic CSS tokens; this keeps the marker consistent without affecting other surfaces.
- Crew Match zones hold role sub-groups (quota/filled/candidates); all transitions (place, place-as across any zone, reject, remove, override) are pure functions in data.ts so quota caps are testable in one place. Suggestions, Place, Review each and Override all offer any zone+role in the event; nothing is zone-locked.
- The running event's zones, roles and zone assignments live in one ZonePlan (src/lib/zone-plan: context separate from provider, mounted inside CrewMatchProvider); the Zones tab and Edit event both read and save it so Remove Zone/Role locks agree. Zone role needs are role + shiftId pairs, and all limit/assignment maths stays in pure functions (create-event/types.ts, zone-plan/crew.ts).
<!-- AGENT-MEMORY:END -->
