import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { useCrewMatch } from "@/lib/crew-match/context";
import { sortByOpenSlots } from "@/lib/crew-match/data";

export const Route = createFileRoute("/zones")({
  head: () => ({
    meta: [
      { title: "Zones · Staffing Summary · Proline" },
      { name: "description", content: "See open and filled crew slots for every event zone at a glance." },
      { property: "og:title", content: "Zones · Staffing Summary · Proline" },
      { property: "og:description", content: "See open and filled crew slots for every event zone at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ZonesPage,
});

function ZonesPage() {
  const { groups } = useCrewMatch();
  const zones = sortByOpenSlots(groups);
  return (
    <AdminShell active="Zones">
      <header className="border-b border-border px-8 py-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-neutral-muted">
          <span>Events</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span>Summer Sound Festival 2026</span>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-foreground">Zones</span>
        </nav>
      </header>
      <section className="px-8 py-6">
        <h1 className="text-2xl font-semibold">Staffing Summary</h1>
        <p className="mt-1 text-sm text-neutral-muted">Most open slots first. Make placement decisions in Crew Match.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {zones.map((g) => {
            const filled = g.totalSlots - g.openSlots;
            const pct = g.totalSlots ? Math.round((filled / g.totalSlots) * 100) : 100;
            return (
              <article key={g.id} className="flex flex-col rounded-card border border-border bg-card p-5">
                <div className="text-xs font-medium text-neutral-subtle">{g.zone}</div>
                <h2 className="text-base font-semibold">{g.role}</h2>
                <div className="mt-4 flex items-baseline justify-between text-sm">
                  <span>
                    <span className="font-semibold">{g.openSlots}</span> <span className="text-neutral-muted">open</span>
                  </span>
                  <span className="text-neutral-muted">
                    {filled} / {g.totalSlots} filled
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-pill bg-neutral-border" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                  <div className={g.openSlots === 0 ? "h-full bg-success" : "h-full bg-primary"} style={{ width: `${pct}%` }} />
                </div>
                <Link
                  to="/"
                  search={{ zone: g.id }}
                  className="mt-5 self-start rounded-lg border border-primary px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle"
                >
                  View Queue
                </Link>
              </article>
            );
          })}
        </div>
      </section>
    </AdminShell>
  );
}
