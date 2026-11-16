import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { cn } from "@/lib/utils";
import { QueueTab } from "@/components/admin/QueueTab";
import { MOCK_GROUPS, type ZoneGroup } from "@/lib/crew-match/data";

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
  const removeFromQueue = (ids: string[], placed: boolean) =>
    setGroups((gs) =>
      gs.map((g) => {
        const placedHere = placed ? g.candidates.filter((c) => ids.includes(c.id)).length : 0;
        return {
          ...g,
          openSlots: Math.max(g.openSlots - placedHere, 0),
          candidates: g.candidates.filter((c) => !ids.includes(c.id)),
        };
      }),
    );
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
              {t === "Queue" ? `Queue · ${queueCount}` : t}
            </button>
          ))}
        </div>
        <div className="mt-6">
          {tab === "Queue" ? (
            <QueueTab
              groups={groups}
              onPlace={(ids) => removeFromQueue(ids, true)}
              onPass={(id) => removeFromQueue([id], false)}
            />
          ) : (
        <div className="flex h-80 items-center justify-center rounded-surface border border-dashed border-border text-sm text-neutral-subtle">
          {tab} content coming next
        </div>
          )}
        </div>
      </section>
    </AdminShell>
  );
}
