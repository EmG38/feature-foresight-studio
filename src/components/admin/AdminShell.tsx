import type { ReactNode } from "react";
import { Building2, CalendarDays, LayoutDashboard, MapPin, Settings, Users } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Companies", icon: Building2 },
  { label: "Events", icon: CalendarDays },
  { label: "Applicants", icon: Users },
  { label: "Zones", icon: MapPin },
  { label: "System Settings", icon: Settings },
];

export function AdminShell({ active, children }: { active: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-border bg-sidebar px-3 py-5">
        <div className="mb-6 flex items-center gap-2 px-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
            P
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Proline</div>
            <div className="text-xs text-neutral-subtle">by Yoram</div>
          </div>
        </div>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ label, icon: Icon }) => {
            const isActive = label === active;
            const cls = cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
              isActive ? "bg-primary-subtle text-primary-hover" : "text-neutral-muted hover:bg-muted hover:text-foreground",
            );
            if (label === "Applicants" || label === "Zones") {
              return label === "Zones" ? (
                <Link key={label} to="/zones" aria-current={isActive ? "page" : undefined} className={cls}>
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              ) : (
                <Link key={label} to="/" search={{ zone: undefined }} aria-current={isActive ? "page" : undefined} className={cls}>
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            }
            return (
              <button
                key={label}
                type="button"
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-subtle text-primary-hover"
                    : "text-neutral-muted hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
