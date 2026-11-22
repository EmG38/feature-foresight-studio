import type { ReactNode } from "react";
import { Bell, ChevronDown, Globe, Building2, CalendarDays, LayoutDashboard, Settings, User, UserPlus, Users, DollarSign } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Companies", icon: Building2 },
  { label: "Events", icon: CalendarDays },
  { label: "Applicants", icon: Users },
  { label: "Requests", icon: UserPlus, chevron: true },
  { label: "Users", icon: User },
  { label: "Revenue", icon: DollarSign },
  { label: "System Settings", icon: Settings },
];

export function AdminShell({ active, children, topLeft, className }: { active: string; children: ReactNode; topLeft?: ReactNode; className?: string }) {
  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="sticky top-0 hidden h-screen md:flex w-60 shrink-0 flex-col bg-sidebar-gradient px-3 py-5 text-sidebar-foreground">
        <div className="mb-8 flex flex-col items-center px-3">
          <div className="flex items-end gap-1">
            <span className="text-4xl font-semibold leading-none text-sidebar-accent-foreground" style={{ fontStyle: "italic" }}>Y</span>
            <span className="text-2xl font-semibold leading-none text-sidebar-accent-foreground" dir="rtl" lang="ar">يُرام</span>
          </div>
          <span className="mt-1 text-sm font-semibold tracking-[0.3em] text-sidebar-accent-foreground">YORAM</span>
        </div>
        <nav className="-mx-3 flex flex-col gap-1">
          {NAV.map(({ label, icon: Icon, chevron }) => {
            const isActive = label === active || (active === "Settings" && label === "System Settings") || (active === "My Applicants" && label === "Applicants");
            const cls = cn(
              "flex items-center gap-3 px-6 py-2.5 text-left text-sm font-medium transition-colors",
              isActive ? "bg-sidebar-active text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            );
            const inner = (
              <>
                <Icon className="h-5 w-5" />
                <span className="flex-1">{label}</span>
                {chevron && <ChevronDown className="h-4 w-4" />}
              </>
            );
            if (label === "System Settings")
              return <Link key={label} to="/settings" aria-current={isActive ? "page" : undefined} className={cls}>{inner}</Link>;
            if (label === "Events" || label === "Applicants")
              return <Link key={label} to="/" search={{ zone: undefined }} aria-current={isActive ? "page" : undefined} className={cls}>{inner}</Link>;
            return <button key={label} type="button" className={cls}>{inner}</button>;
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
