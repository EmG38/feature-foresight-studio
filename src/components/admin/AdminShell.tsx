import type { ReactNode } from "react";
import { Bell, ChevronDown, Globe, Building2, CalendarDays, LayoutDashboard, Settings, UserCog, Users, Wallet } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

// Matches the real Figma sidebar exactly (labels + order) — re-pulled from the file, not guessed.
// "Create Event" and "Zones" are intentionally NOT here: in the real product neither is a top-level
// page — Create Event lives under Events, and Zones is a per-event tab (see index.tsx's EVENT_TABS).
const NAV = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Events", icon: CalendarDays },
  { label: "Clients Managements", icon: Building2 },
  { label: "Team & Permissions", icon: UserCog },
  { label: "Finance", icon: Wallet },
  { label: "My Applicants", icon: Users },
  { label: "Settings", icon: Settings },
];

export function AdminShell({ active, children, topLeft, className }: { active: string; children: ReactNode; topLeft?: ReactNode; className?: string }) {
  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 hidden h-screen md:flex w-60 shrink-0 flex-col bg-sidebar-gradient px-3 py-5 text-sidebar-foreground">
        <div className="mb-8 flex items-center gap-2.5 px-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-logo-gradient text-base font-semibold text-sidebar-accent-foreground">
            Y
          </div>
          <span className="text-lg font-semibold tracking-[0.18em] text-sidebar-accent-foreground">YORAM</span>
        </div>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ label, icon: Icon }) => {
            const isActive = label === active;
            const cls = cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
              isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            );
            if (label === "Settings") {
              // Figma shows an expand chevron here (likely holds sub-pages like System Settings) — kept visual-only for now, no sub-items built yet.
              return (
                <Link key={label} to="/settings" aria-current={isActive ? "page" : undefined} className={cls}>
                  <Icon className="h-4 w-4" />
                  <span className="flex-1">{label}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </Link>
              );
            }
            if (label === "Events") {
              // No Events list page exists yet in this prototype — Create Event is the one built screen under it.
              return (
                <Link key={label} to="/" search={{ zone: undefined }} aria-current={isActive ? "page" : undefined} className={cls}>
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            }
            if (label === "My Applicants") {
              return (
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
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>
      </aside>
      <main className={"min-w-0 flex-1 " + (className ?? "")}>
        <div className="flex h-14 items-center justify-end gap-2 border-b border-border bg-background px-8">
          {topLeft && <div className="mr-auto min-w-0">{topLeft}</div>}
          <button type="button" aria-label="Notifications" className="rounded-pill p-2 text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
            <Bell className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Language" className="rounded-pill p-2 text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
            <Globe className="h-5 w-5" />
          </button>
          <div className="ml-2 flex h-8 w-8 items-center justify-center rounded-pill bg-primary text-xs font-semibold text-primary-foreground" aria-label="Signed in as SA">
            SA
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
