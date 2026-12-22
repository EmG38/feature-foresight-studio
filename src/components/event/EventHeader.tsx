import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { EVENT_NAME, EVENT_TABS, type EventTab } from "@/lib/event";

/** Breadcrumb, the event banner with Edit Event, and the event's tabs: the same above every tab. */
export function EventHeader({
  active,
  zone,
}: {
  active: EventTab;
  /** A zone's own page under the Zones tab. */ zone?: string | undefined;
}) {
  return (
    <>
      <header className="px-8 pt-4">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm text-neutral-muted"
        >
          <span>Events List</span>
          <span className="text-neutral-subtle">/</span>
          <span>Ongoing</span>
          <span className="text-neutral-subtle">/</span>
          {zone ? (
            <>
              <span>{EVENT_NAME}</span>
              <span className="text-neutral-subtle">/</span>
              <Link to="/zones" search={{}} className="hover:text-primary">
                Zones
              </Link>
              <span className="text-neutral-subtle">/</span>
              <span aria-current="page" className="font-medium text-primary">
                {zone}
              </span>
            </>
          ) : (
            <span className="font-medium text-primary">{EVENT_NAME}</span>
          )}
        </nav>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-sidebar-gradient px-6 py-5 text-sidebar-accent-foreground">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill bg-background text-lg font-semibold text-primary-hover">
            SS
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-semibold">{EVENT_NAME}</h1>
              <span className="rounded-pill bg-success px-3 py-0.5 text-xs font-medium text-sidebar-accent-foreground">
                Ongoing
              </span>
            </div>
            <p className="mt-1 text-sm text-sidebar-foreground">
              Riyadh Boulevard · Event ID: #EV-2026-0962
            </p>
          </div>
          <Link
            to="/events/edit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-logo-gradient px-5 text-sm font-medium text-sidebar-accent-foreground hover:opacity-90"
          >
            <Pencil className="h-4 w-4" /> Edit Event
          </Link>
        </div>
      </header>
      <nav
        aria-label="Event sections"
        className="flex gap-6 overflow-x-auto border-b border-border px-8"
      >
        {EVENT_TABS.map((t) => {
          const cls = cn(
            "-mb-px whitespace-nowrap border-b-2 py-3 text-sm font-medium",
            t === active ? "border-primary text-primary" : "border-transparent text-neutral-muted",
          );
          const current = t === active ? ("page" as const) : undefined;
          if (t === "Applicants")
            return (
              <Link
                key={t}
                to="/"
                search={{ zone: undefined }}
                aria-current={current}
                className={cn(cls, "hover:text-foreground")}
              >
                {t}
              </Link>
            );
          if (t === "Zones")
            return (
              <Link
                key={t}
                to="/zones"
                aria-current={current}
                className={cn(cls, "hover:text-foreground")}
              >
                {t}
              </Link>
            );
          return (
            <span key={t} aria-current={current} className={cls}>
              {t}
            </span>
          );
        })}
      </nav>
    </>
  );
}
