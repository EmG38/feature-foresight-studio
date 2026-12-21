import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { dsToast } from "@/components/ui/ds-toast";
import { cn } from "@/lib/utils";
import type { PrototypeRole } from "@/lib/prototype/role";
import logoMark from "@/assets/sidebar/logo-mark.svg";
import logoWord from "@/assets/sidebar/logo-word.svg";
import chevron from "@/assets/sidebar/chevron.svg";
import logout from "@/assets/sidebar/logout.svg";
import dashboard from "@/assets/sidebar/dashboard.svg";
import companies from "@/assets/sidebar/companies.svg";
import events from "@/assets/sidebar/events.svg";
import eventsActive from "@/assets/sidebar/events-active.svg";
import clients from "@/assets/sidebar/clients.svg";
import team from "@/assets/sidebar/team.svg";
import finance from "@/assets/sidebar/finance.svg";
import user from "@/assets/sidebar/user.svg";
import requests from "@/assets/sidebar/requests.svg";
import revenue from "@/assets/sidebar/revenue.svg";
import settings from "@/assets/sidebar/settings.svg";

/** Which item is the current page. The same keys work for both roles. */
export type SidebarPage = "events" | "applicants" | "settings";

/** An icon from Figma, drawn at its own size in the middle of a 24px box. */
interface Icon {
  src: string;
  w: number;
  h: number;
  /** Figma draws these at half opacity when the item isn't the current page. */
  dim?: boolean;
}
const ic = (src: string, w: number, h: number, dim = false): Icon => ({ src, w, h, dim });
const ICONS = {
  dashboard: ic(dashboard, 24, 24),
  companies: ic(companies, 24, 24),
  events: ic(events, 21, 22, true),
  clients: ic(clients, 20.5, 20.75, true),
  team: ic(team, 24, 24),
  finance: ic(finance, 24, 24),
  user: ic(user, 19.5, 21.5, true),
  requests: ic(requests, 21.75, 19.5, true),
  revenue: ic(revenue, 16, 22, true),
  settings: ic(settings, 20.5, 20.5, true),
};
const EVENTS_ACTIVE = ic(eventsActive, 30, 31);

interface Item {
  label: string;
  icon: Icon;
  page?: SidebarPage;
  /** Opens a group, like Settings or Requests. */
  chevron?: boolean;
  to?: "/" | "/settings";
}

/** Figma "Company Sidebar" (5627:37188) and "Sidebar" (9749:14100), in their order. */
const ITEMS: Record<PrototypeRole, Item[]> = {
  company: [
    { label: "Dashboard", icon: ICONS.dashboard },
    { label: "Events", icon: ICONS.events, page: "events", to: "/" },
    { label: "Clients Managements", icon: ICONS.clients },
    { label: "Team & Permissions", icon: ICONS.team },
    { label: "Finance", icon: ICONS.finance },
    { label: "Applicants", icon: ICONS.user, page: "applicants" },
    { label: "Settings", icon: ICONS.settings, page: "settings", chevron: true },
  ],
  superadmin: [
    { label: "Dashboard", icon: ICONS.dashboard },
    { label: "Companies", icon: ICONS.companies },
    { label: "Events", icon: ICONS.events, page: "events", to: "/" },
    // Figma uses the calendar for Applicants here, as in the file.
    { label: "Applicants", icon: ICONS.events, page: "applicants" },
    { label: "Requests", icon: ICONS.requests, chevron: true },
    { label: "Users", icon: ICONS.user },
    { label: "Revenue", icon: ICONS.revenue },
    { label: "System Settings", icon: ICONS.settings, page: "settings", to: "/settings" },
  ],
};

const ROW =
  "flex w-full items-center gap-2 px-3 text-left text-base font-semibold leading-6 transition-colors";
const ACTIVE =
  "border-t-2 border-[#af55eb] text-white [background-image:linear-gradient(90deg,rgba(217,70,239,0.4)_-3.47%,rgba(124,58,237,0.4)_9.37%,rgba(150,69,255,0.2)_73.99%,rgba(217,70,239,0.6)_100%)]";
const IDLE = "text-white/50 hover:bg-white/5 hover:text-white/80";

const notHere = (label: string) =>
  dsToast("info", `${label} isn't part of this prototype`, `nav-${label}`);

function ItemIcon({ icon, on }: { icon: Icon; on: boolean }) {
  const glow =
    on &&
    "[filter:drop-shadow(-0.5px_0.5px_4px_#6ae3f940)_drop-shadow(0.5px_-0.5px_4px_#d946ef4d)]";
  return (
    <span className="relative flex size-6 shrink-0 items-center justify-center overflow-visible">
      <img
        src={icon.src}
        alt=""
        width={icon.w}
        height={icon.h}
        style={{ width: icon.w, height: icon.h }}
        className={cn("max-w-none", icon.dim && !on && "opacity-50", glow)}
      />
    </span>
  );
}

/** The one sidebar: 216px, full height, the Figma gradient. `role` picks its items. */
export function Sidebar({ role, page }: { role: PrototypeRole; page?: SidebarPage | undefined }) {
  const [settingsOpen, setSettingsOpen] = useState(page === "settings");
  return (
    <aside
      aria-label={role === "company" ? "Company admin menu" : "Super admin menu"}
      className="sticky top-0 hidden h-screen w-[216px] shrink-0 flex-col gap-1 bg-gradient-to-b from-[#31237d] to-[#5b21b6] py-6 font-sans md:flex"
    >
      <div className="flex h-20 shrink-0 items-center justify-center">
        <img src={logoMark} alt="" width={44} height={50} className="h-[50px] w-[44px]" />
        <img src={logoWord} alt="Yoram" width={96} height={50} className="h-[50px] w-24" />
      </div>
      <nav className="flex flex-col">
        {ITEMS[role].map((item) => {
          const on = !!page && item.page === page;
          const icon = on && item.label === "Events" ? EVENTS_ACTIVE : item.icon;
          const inner = (
            <>
              <ItemIcon icon={icon} on={on} />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.chevron && (
                <img
                  src={chevron}
                  alt=""
                  width={16}
                  height={16}
                  className={cn(
                    "size-4 transition-transform duration-200",
                    item.label === "Settings" && settingsOpen && "rotate-180",
                  )}
                />
              )}
            </>
          );
          const cls = cn(ROW, item.chevron ? "gap-3 py-2" : "h-12", on ? ACTIVE : IDLE);
          if (role === "company" && item.label === "Settings")
            return (
              <div key={item.label} className="flex flex-col gap-1">
                <button
                  type="button"
                  aria-expanded={settingsOpen}
                  onClick={() => setSettingsOpen((o) => !o)}
                  className={cn(ROW, "gap-3 py-2", on ? "text-white" : IDLE)}
                >
                  {inner}
                </button>
                {settingsOpen && (
                  <Link
                    to="/settings"
                    aria-current={on ? "page" : undefined}
                    className={cn(ROW, "h-10 pl-12 text-sm", on ? ACTIVE : IDLE)}
                  >
                    AI Matching Weights
                  </Link>
                )}
              </div>
            );
          if (item.to === "/")
            return (
              <Link
                key={item.label}
                to="/"
                search={{ zone: undefined }}
                aria-current={on ? "page" : undefined}
                className={cls}
              >
                {inner}
              </Link>
            );
          if (item.to === "/settings")
            return (
              <Link
                key={item.label}
                to="/settings"
                aria-current={on ? "page" : undefined}
                className={cls}
              >
                {inner}
              </Link>
            );
          return (
            <button
              key={item.label}
              type="button"
              aria-current={on ? "page" : undefined}
              onClick={() => notHere(item.label)}
              className={cls}
            >
              {inner}
            </button>
          );
        })}
      </nav>
      <div className="flex-1" />
      <button
        type="button"
        onClick={() => notHere("Logout")}
        className="flex w-full items-center gap-2 border-t border-[#5b21b6] px-3 py-4 text-left text-base font-semibold leading-6 text-white hover:bg-white/5"
      >
        <ItemIcon icon={ic(logout, 24, 24)} on={false} />
        Logout
      </button>
    </aside>
  );
}
