import { Button } from "@/components/ui/button";
import type { ReactNode } from "react";
import { Bell, Globe } from "lucide-react";
import { Sidebar, type SidebarPage } from "@/components/admin/Sidebar";
import { usePrototypeRole } from "@/lib/prototype/role";

export function AdminShell({
  active,
  children,
  topLeft,
  className,
}: {
  active?: SidebarPage | undefined;
  children: ReactNode;
  topLeft?: ReactNode;
  className?: string;
}) {
  const role = usePrototypeRole();
  return (
    <div className="flex min-h-screen w-full bg-background">
      <Sidebar role={role} page={active} />
      <main className={"min-w-0 flex-1 " + (className ?? "")}>
        <div className="flex h-14 items-center justify-end gap-2 border-b border-border bg-background px-8">
          {topLeft && <div className="mr-auto min-w-0">{topLeft}</div>}
          <Button variant="neutral-ghost" size="icon" type="button" aria-label="Notifications">
            <Bell className="h-5 w-5" />
          </Button>
          <Button variant="neutral-ghost" size="icon" type="button" aria-label="Language">
            <Globe className="h-5 w-5" />
          </Button>
          <div
            className="ml-2 flex h-8 w-8 items-center justify-center rounded-pill bg-primary text-xs font-semibold text-primary-foreground"
            aria-label={
              role === "company" ? "Signed in as company admin" : "Signed in as super admin"
            }
          >
            {role === "company" ? "CA" : "SA"}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
