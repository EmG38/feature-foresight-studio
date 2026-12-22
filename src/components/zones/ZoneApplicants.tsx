import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Plus, SlidersHorizontal, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { dsToast } from "@/components/ui/ds-toast";
import { PopupModal, ProfileCard } from "@/components/ui/popup-modal";
import { SearchBox } from "@/components/admin/ai/SearchBox";
import { Select } from "@/components/admin/ai/Select";
import { initials } from "@/lib/crew-match/data";
import { capacityOf, type RoleCapacity } from "@/lib/create-event/types";
import type { PlanZone } from "@/lib/zone-plan/context";
import { useZonePlan } from "@/lib/zone-plan/context";
import { assignBlock, zoneCrew, type CrewMember } from "@/lib/zone-plan/crew";
import { cn } from "@/lib/utils";

const shiftName = (capacity: RoleCapacity[], role: string, shiftId: string) =>
  capacity.find((c) => c.name === role)?.shifts.find((s) => s.id === shiftId)?.slot || "No shift";

function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/** A zone's own page in the Zones tab: its supervisor and the applicants assigned to it. */
export function ZoneApplicants({ zone }: { zone: PlanZone }) {
  const { crew, roles, zones, setZones, supervisors, assign, unassign } = useZonePlan();
  const capacity = capacityOf(roles);
  const [query, setQuery] = useState("");
  const [filtering, setFiltering] = useState(false);
  const [roleFilter, setRoleFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(5);
  const [assigning, setAssigning] = useState(false);
  const [pickingSupervisor, setPickingSupervisor] = useState(false);
  const [leaving, setLeaving] = useState<CrewMember | null>(null);
  const [supervisorLeaving, setSupervisorLeaving] = useState(false);

  const supervisor = supervisors.find((s) => s.id === zone.supervisorId);
  const setSupervisor = (id: string | undefined) =>
    setZones((list) =>
      list.map((z) =>
        z.id === zone.id
          ? {
              ...z,
              supervisorId: id,
              zoneManager: supervisors.find((s) => s.id === id)?.name ?? "",
            }
          : z,
      ),
    );
  const members = zoneCrew(crew, zone.id);
  const q = query.trim().toLowerCase();
  const rows = members.filter(
    (m) =>
      (!q || m.name.toLowerCase().includes(q) || m.staffId.toLowerCase().includes(q)) &&
      (roleFilter === "all" || m.role === roleFilter) &&
      (genderFilter === "all" || m.gender === genderFilter),
  );
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, pages - 1);
  const shown = rows.slice(current * perPage, (current + 1) * perPage);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(0);
          }}
          placeholder="Search by Name/ID"
        />
        <div className="flex gap-2">
          <Button variant="brand" size="ds-36" type="button" onClick={() => setAssigning(true)}>
            <Plus /> Assign Applicant
          </Button>
          <Button
            variant="neutral"
            size="ds-36"
            type="button"
            aria-expanded={filtering}
            onClick={() => setFiltering(!filtering)}
          >
            <SlidersHorizontal /> Filter
          </Button>
        </div>
      </div>
      {filtering && (
        <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
          <Select
            label="Role"
            value={roleFilter}
            options={[
              { value: "all", label: "All roles" },
              ...zone.roles.map((r) => r.role).filter((r, i, a) => r && a.indexOf(r) === i),
            ]}
            onChange={(v) => {
              setRoleFilter(v);
              setPage(0);
            }}
          />
          <Select
            label="Gender"
            value={genderFilter}
            options={[{ value: "all", label: "All genders" }, "Male", "Female"]}
            onChange={(v) => {
              setGenderFilter(v);
              setPage(0);
            }}
          />
        </div>
      )}

      <section className="mt-4 flex flex-wrap items-center gap-3 rounded-card border border-border bg-card px-5 py-4">
        <Avatar
          name={supervisor?.name ?? "?"}
          className={cn("h-11 w-11 text-sm", !supervisor && "bg-muted text-neutral-subtle")}
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-neutral-muted">Supervisor</p>
          <p
            className={cn(
              "truncate text-sm font-medium",
              !supervisor && "font-normal text-neutral-muted",
            )}
          >
            {supervisor?.name ?? "Not assigned yet"}
          </p>
        </div>
        {supervisor && (
          <Button
            variant="danger-outline"
            size="ds-36"
            type="button"
            onClick={() => setSupervisorLeaving(true)}
          >
            Unassign
          </Button>
        )}
        <Button
          variant="brand-outline"
          size="ds-36"
          type="button"
          onClick={() => setPickingSupervisor(true)}
        >
          {supervisor ? "Change Supervisor" : "Assign Supervisor"}
        </Button>
      </section>

      <div className="mt-4 overflow-x-auto rounded-card border border-border bg-card">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-muted text-xs">
              {["ID", "Staff / Applicant", "Role", "Shift", "Gender", "Rating", "Action"].map(
                (h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {shown.map((m) => (
              <tr key={m.id} className="border-t border-border">
                <td className="px-4 py-3 text-neutral-muted">{m.staffId}</td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={m.name} className="h-8 w-8" />
                    <span className="font-medium">{m.name}</span>
                  </span>
                </td>
                <td className="px-4 py-3">{m.role}</td>
                <td className="px-4 py-3">{shiftName(capacity, m.role, m.shiftId)}</td>
                <td className="px-4 py-3">{m.gender}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-warning-400 text-warning-400" />
                    {m.rating.toFixed(1)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Button
                    variant="danger-outline"
                    size="ds-xs"
                    type="button"
                    onClick={() => setLeaving(m)}
                  >
                    Unassign
                  </Button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr className="border-t border-border">
                <td colSpan={7} className="px-4 py-10 text-center text-neutral-muted">
                  {members.length === 0
                    ? "No applicants assigned to this zone yet."
                    : "No applicants match your search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-muted">
        <span>
          Showing {rows.length === 0 ? 0 : current * perPage + 1}-
          {Math.min(rows.length, (current + 1) * perPage)} of {rows.length} applicants
        </span>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2">
            Number Of Rows
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setPage(0);
              }}
              className="h-8 rounded-lg border border-border bg-background px-2 text-foreground outline-none focus:border-primary"
            >
              {[5, 10, 20].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-1">
            {Array.from({ length: pages }, (_, i) => i)
              .slice(Math.max(0, current - 2), Math.max(0, current - 2) + 5)
              .map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-current={i === current ? "page" : undefined}
                  onClick={() => setPage(i)}
                  className={cn(
                    "h-8 min-w-8 rounded-lg border px-2",
                    i === current
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:border-primary-soft",
                  )}
                >
                  {i + 1}
                </button>
              ))}
          </div>
        </div>
      </div>

      <AssignApplicants
        open={assigning}
        onClose={() => setAssigning(false)}
        zone={zone}
        crew={crew}
        capacity={capacity}
        onAssign={(ids) => {
          assign(ids, zone.id);
          setAssigning(false);
          dsToast(
            "success",
            `${ids.length} ${ids.length === 1 ? "user has" : "users have"} been assigned to the zone successfully.`,
          );
        }}
      />
      <SupervisorPicker
        open={pickingSupervisor}
        onClose={() => setPickingSupervisor(false)}
        current={supervisor}
        choices={supervisors.filter(
          (s) =>
            s.id !== zone.supervisorId &&
            !zones.some((z) => z.id !== zone.id && z.supervisorId === s.id),
        )}
        onPick={(id) => {
          setSupervisor(id);
          setPickingSupervisor(false);
          dsToast("success", "Supervisor has been assigned to the zone successfully.");
        }}
      />
      <PopupModal
        open={!!leaving}
        onClose={() => setLeaving(null)}
        tone="danger"
        title="Confirm un-assignment"
        lead={
          leaving && (
            <ProfileCard
              name={leaving.name}
              sub={`Role: ${leaving.role} · ${shiftName(capacity, leaving.role, leaving.shiftId)}`}
            />
          )
        }
        description="Are you sure you want to unassign this applicant from their zone?"
        confirmLabel="Unassign"
        onConfirm={() => {
          if (leaving) unassign([leaving.id]);
          setLeaving(null);
          dsToast("success", "1 user has been unassigned from the zone successfully.");
        }}
      >
        <Note>
          Allocation status: Assigned →{" "}
          <span className="font-medium text-foreground">Unassigned</span>
        </Note>
      </PopupModal>
      <PopupModal
        open={supervisorLeaving}
        onClose={() => setSupervisorLeaving(false)}
        tone="danger"
        title="Confirm un-assignment"
        lead={
          supervisor && <ProfileCard name={supervisor.name} sub={`Supervisor · ${zone.name}`} />
        }
        description="Are you sure you want to unassign this supervisor from their zone?"
        confirmLabel="Unassign"
        onConfirm={() => {
          setSupervisor(undefined);
          setSupervisorLeaving(false);
          dsToast("success", "Supervisor has been unassigned from the zone successfully.");
        }}
      >
        <div className="flex flex-col gap-2">
          <Note>Zones will have no Supervisor</Note>
          <Note>Applicants assigned to this zone stay assigned</Note>
        </div>
      </PopupModal>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-muted px-3 py-2 text-[13px] text-neutral-muted">{children}</p>;
}

function AssignApplicants({
  open,
  onClose,
  zone,
  crew,
  capacity,
  onAssign,
}: {
  open: boolean;
  onClose: () => void;
  zone: PlanZone;
  crew: CrewMember[];
  capacity: RoleCapacity[];
  onAssign: (ids: string[]) => void;
}) {
  // "zone": everyone matching one of the zone's role + shift pairs.
  const [role, setRole] = useState("zone");
  const [shift, setShift] = useState("all");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const filters = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) {
      setRole("zone");
      setShift("all");
      setPicked(new Set());
    }
  }, [open]);

  const free = crew.filter((m) => !m.zoneId);
  const list = free.filter((m) =>
    role === "zone"
      ? zone.roles.some((r) => r.role === m.role && r.shiftId === m.shiftId)
      : m.role === role && (shift === "all" || m.shiftId === shift),
  );
  const toggle = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const shifts = capacity.find((c) => c.name === role)?.shifts ?? [];

  return (
    <PopupModal
      open={open}
      onClose={onClose}
      title="Assign zone applicants"
      divider={false}
      confirmLabel="Assign Selected"
      confirmOff={picked.size === 0 ? "Select at least one applicant" : undefined}
      onConfirm={() => onAssign([...picked])}
    >
      <div ref={filters} className="grid grid-cols-2 gap-3">
        <Select
          label="Applicant's role"
          showLabel
          value={role}
          options={[{ value: "zone", label: "This zone's roles" }, ...capacity.map((c) => c.name)]}
          onChange={(v) => {
            setRole(v);
            setShift("all");
          }}
        />
        <Select
          label="Shift"
          showLabel
          value={shift}
          options={[
            { value: "all", label: role === "zone" ? "This zone's shifts" : "All shifts" },
            ...shifts.map((s) => ({
              value: s.id,
              label: [s.label, s.slot].filter(Boolean).join(" · "),
            })),
          ]}
          onChange={setShift}
        />
      </div>
      {list.length === 0 ? (
        <div className="mt-4 rounded-xl bg-muted px-4 py-8 text-center">
          {free.length === 0 ? (
            <p className="font-medium">All applicants are already assigned</p>
          ) : (
            <>
              <p className="text-neutral-muted">
                Everyone matching {role === "zone" ? "this zone's roles" : role} for this event is
                already in a zone. Change the role filter or check the zone's applicant list.
              </p>
              <button
                type="button"
                className="mt-2 font-medium text-primary hover:underline"
                onClick={() => {
                  const el = filters.current?.querySelector("select");
                  el?.focus();
                  try {
                    el?.showPicker();
                  } catch {
                    // Focus alone is enough where the picker can't be opened from code.
                  }
                }}
              >
                Change Role
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="mt-4 flex max-h-72 flex-col gap-2 overflow-y-auto">
          {list.map((m) => {
            const off = assignBlock(m, zone.roles, crew, zone.id, picked);
            return (
              <li key={m.id}>
                <label
                  className={cn(
                    "flex items-center gap-3 rounded-xl border border-border px-3 py-2.5",
                    off
                      ? "cursor-not-allowed bg-muted/60 text-neutral-subtle"
                      : "cursor-pointer hover:border-primary-soft",
                    picked.has(m.id) && "border-primary bg-primary-subtle/40",
                  )}
                >
                  <Avatar name={m.name} className={cn(off && "bg-muted text-neutral-subtle")} />
                  <span className="min-w-0 flex-1 leading-5">
                    <span className="block truncate font-medium">{m.name}</span>
                    <span className={cn("block truncate text-xs", !off && "text-neutral-muted")}>
                      Role: {m.role} · {shiftName(capacity, m.role, m.shiftId)} · {m.gender}
                      {off && ` · ${off}`}
                    </span>
                  </span>
                  <Checkbox
                    aria-label={`Select ${m.name}`}
                    checked={picked.has(m.id)}
                    disabled={!!off}
                    onCheckedChange={() => toggle(m.id)}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-[13px] text-neutral-muted">{picked.size} selected</p>
    </PopupModal>
  );
}

function SupervisorPicker({
  open,
  onClose,
  current,
  choices,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  current: { id: string; name: string } | undefined;
  /** Accepted supervisors not leading another zone. */
  choices: { id: string; name: string; staffId: string }[];
  onPick: (id: string) => void;
}) {
  const [picked, setPicked] = useState("");
  useEffect(() => {
    if (open) setPicked("");
  }, [open]);
  const next = choices.find((s) => s.id === picked);
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      title={current ? "Change Supervisor" : "Assign Supervisor"}
      divider={false}
      confirmLabel={current ? "Change and Save" : "Assign"}
      confirmOff={
        choices.length === 0 ? "No available supervisor" : next ? undefined : "Select a supervisor"
      }
      onConfirm={() => next && onPick(next.id)}
    >
      {choices.length === 0 ? (
        <p className="rounded-xl bg-muted px-4 py-8 text-center font-medium">
          No Available Supervisor
        </p>
      ) : (
        <div
          role="radiogroup"
          aria-label="Supervisor"
          className="flex max-h-72 flex-col gap-2 overflow-y-auto"
        >
          {choices.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={picked === s.id}
              onClick={() => setPicked(s.id)}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left",
                picked === s.id
                  ? "border-primary bg-primary-subtle/40"
                  : "border-border hover:border-primary-soft",
              )}
            >
              <Avatar name={s.name} />
              <span className="min-w-0 flex-1 leading-5">
                <span className="block truncate font-medium">{s.name}</span>
                <span className="block text-xs text-neutral-muted">Supervisor · {s.staffId}</span>
              </span>
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-pill border",
                  picked === s.id ? "border-primary" : "border-neutral-border",
                )}
              >
                {picked === s.id && <span className="h-2 w-2 rounded-pill bg-primary" />}
              </span>
            </button>
          ))}
        </div>
      )}
      {current && next && (
        <p className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-muted px-3 py-2 text-[13px]">
          <span className="text-neutral-muted">Replacing</span>
          <span className="font-medium">{current.name}</span>
          <ArrowLeftRight className="h-3.5 w-3.5 text-neutral-muted" />
          <span className="font-medium">{next.name}</span>
        </p>
      )}
    </PopupModal>
  );
}
