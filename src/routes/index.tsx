import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { cn } from "@/lib/utils";
import { QueueTab } from "@/components/admin/QueueTab";
import { MOCK_GROUPS, removePlaced, type MovedEntry, type ZoneGroup } from "@/lib/crew-match/data";
import { MovedTable } from "@/components/admin/MovedTable";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Crew Match · Proline" },
      { name: "description", content: "Review scored applicant matches and approve crew for your event." },
      { property: "og:title", content: "Crew Match · Proline" },
      { property: "og:description", content: "Review scored applicant matches and approve crew for your event." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CrewMatchPage,
});

const EVENT_NAME = "Summer Sound Festival 2026";
const TABS = ["Queue", "Placed", "Rejected", "Removed"] as const;
type Tab = (typeof TABS)[number];

function CrewMatchPage() {
  const [tab, setTab] = useState<Tab>("Queue");
  const [groups, setGroups] = useState<ZoneGroup[]>(MOCK_GROUPS);
  const queueCount = groups.reduce((n, g) => n + g.candidates.length, 0);
  const [placed, setPlaced] = useState<MovedEntry[]>([]);
  const [rejected, setRejected] = useState<MovedEntry[]>([]);
  const [removed, setRemoved] = useState<MovedEntry[]>([]);
  const counts: Record<Tab, number> = { Queue: queueCount, Placed: placed.length, Rejected: rejected.length, Removed: removed.length };

  const take = (ids: string[], decrement: boolean): MovedEntry[] => {
    const now = new Date();
    const out: MovedEntry[] = [];
    for (const g of groups) for (const c of g.candidates) if (ids.includes(c.id)) out.push({ candidate: c, zone: g.zone, role: g.role, date: now });
    setGroups((gs) =>
      gs.map((g) => {
        const n = g.candidates.filter((c) => ids.includes(c.id)).length;
        return { ...g, openSlots: decrement ? Math.max(g.openSlots - n, 0) : g.openSlots, candidates: g.candidates.filter((c) => !ids.includes(c.id)) };
      }),
    );
    return out;
  };
  const place = (ids: string[]) => { const moved = take(ids, true); setPlaced((p) => [...moved, ...p]); };
  const pass = (id: string, reason: string) => { const moved = take([id], false).map((m) => ({ ...m, reason })); setRejected((r) => [...moved, ...r]); };
  const remove = (id: string, reason: string) => {
    const next = removePlaced(placed, removed, groups, id, reason, new Date());
    setPlaced(next.placed);
    setRemoved(next.removed);
    setGroups(next.groups);
  };

  return (
    <AdminShell active="Applicants">
      <header className="border-b border-border px-8 py-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-muted">
          <span>Events</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span>{EVENT_NAME}</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-foreground">Crew Match</span>
        </nav>
      </header>
      <section className="px-8 py-6">
        <h1 className="text-2xl font-semibold">Crew Match</h1>
        <div role="tablist" className="mt-5 inline-flex gap-1 rounded-pill border border-border p-1">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "rounded-pill px-4 py-1.5 text-sm font-medium transition-colors",
                tab === t ? "bg-primary text-primary-foreground" : "text-neutral-muted hover:text-foreground",
              )}
            >
              {`${t} · ${counts[t]}`}
            </button>
          ))}
        </div>
        <div className="mt-6">
          {tab === "Queue" && <QueueTab groups={groups} onPlace={place} onPass={pass} />}
          {tab === "Placed" && <MovedTable entries={placed} kind="placed" empty="No one placed yet" onRemove={remove} />}
          {tab === "Rejected" && <MovedTable entries={rejected} kind="rejected" empty="No one rejected yet" />}
          {tab === "Removed" && <MovedTable entries={removed} kind="removed" empty="No one removed yet" />}
        </div>
      </section>
    </AdminShell>
  );
}
