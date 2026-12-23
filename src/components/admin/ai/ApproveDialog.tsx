import { ScopeField } from "./ScopeButton";
import { pickedCount, type Scopes } from "./scopes";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RoleName } from "./RoleName";
import { ACCEPT_NOTICE } from "@/lib/crew-match/notify";
import { ChevronDown, ChevronRight } from "lucide-react";
import { summarize, summaryLine } from "@/lib/crew-match/summary";
import { PopupModal, ProfileCard } from "@/components/ui/popup-modal";
import { HeadsUpNote } from "@/components/admin/TierChip";
import { fireConfetti } from "@/lib/confetti";
import {
  ROLES,
  SHIFTS,
  openSlots,
  type Candidate,
  type Role,
  type ZoneGroup,
} from "@/lib/crew-match/data";
import { applicants, crew } from "@/lib/crew-match/copy";
import { READY_SCORE, applicantMeta } from "@/lib/crew-match/score";
import { Select, type Option } from "./Select";

export interface ApproveTarget {
  c: Candidate;
  role: Role;
  /** Zone name, when this person is going straight into a zone. */
  zone?: string | undefined;
  /** Id of that zone: what the zone picker starts on. */
  groupId?: string | undefined;
  /** The shift of the zone role they go to. */
  shift?: string | undefined;
  /** No zone has a place for them: they join without one. */
  noZone?: boolean | undefined;
  /** By role: they don't fit any open role. */
  noRole?: boolean | undefined;
}

export type RoleChange = { role: Role; shift: string };

interface Props {
  /** Who is being approved; empty closes the pop-up. One person shows their card, more shows a count. */
  targets: ApproveTarget[];
  /**
   * approve: accepting by hand. accept: the same question with the AI look.
   * place: the AI confirmation for people who already joined and are getting a zone.
   */
  variant?: "approve" | "accept" | "place";
  /** Offer "Change role". Always on for approve. */
  allowChange?: boolean;
  /** The zones to choose from. Starts on the zone the people are shown in, if there is one. */
  zones?: ZoneGroup[] | undefined;
  /** The choice that picks no zone. By role it says "Assign later": that view has no zones. */
  laterLabel?: string | undefined;
  /** Cancelled, or the success state has finished. */
  onClose: () => void;
  /** Runs at once on confirm; the pop-up then shows the success check and calls onClose. */
  /**
   * zone: the picked zone's id, null for "No zone yet", undefined when everyone keeps their own
   * suggested zone (or there was nothing to pick).
   */
  onApprove: (change: RoleChange | null, zone?: string | null) => void;
}

const NO_ZONE = "none";
/** Several people, each with their own suggested zone. */
const OWN_ZONE = "own";
/** Every zone with its open places. One that can't take all these people is listed, disabled. */
const zoneOptions = (groups: ZoneGroup[], roles: Role[]): Option[] => {
  const need = new Map<Role, number>();
  for (const r of roles) need.set(r, (need.get(r) ?? 0) + 1);
  const only = need.size === 1 ? roles[0] : undefined;
  return groups.map((g) => {
    const openFor = (role: Role) => {
      const r = g.roles.find((x) => x.role === role);
      return r ? openSlots(r) : 0;
    };
    const fits = [...need].every(([role, n]) => openFor(role) >= n);
    const open = only ? openFor(only) : 0;
    const state = !only
      ? fits
        ? "enough places"
        : "not enough places"
      : !g.roles.some((r) => r.role === only)
        ? `${only} not needed`
        : open === 0
          ? only === "Supervisor"
            ? "already has a supervisor"
            : "full"
          : fits
            ? `${open} open`
            : `only ${open} open`;
    return { value: g.id, label: `${g.zone} · ${g.area} (${state})`, disabled: !fits };
  });
};
/** The zone everyone here is shown in; "own" when they differ. */
const startZone = (targets: ApproveTarget[]) => {
  const ids = new Set(targets.map((t) => t.groupId));
  if (ids.size > 1) return OWN_ZONE;
  return [...ids][0] ?? NO_ZONE;
};

/** Every accept goes through here: one review pop-up, then the same success moment. */
export function ApproveDialog({
  targets,
  variant = "approve",
  allowChange = variant === "approve",
  zones,
  laterLabel = "No zone yet",
  scopes,
  onClose,
  onApprove,
}: Props & {
  /** Accept all / Assign all: who it takes, picked at the top of the pop-up. */
  scopes?: Scopes | undefined;
}) {
  // Accept all / Assign all stays open with nobody picked yet.
  const open = targets.length > 0 || !!scopes;
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef({ targets, variant, allowChange, scopes });
  if (open) last.current = { targets, variant, allowChange, scopes };
  const pickFrom = last.current.scopes;
  const shown = last.current;
  const n = shown.targets.length;
  const single = n === 1 ? shown.targets[0] : undefined;

  const [mode, setMode] = useState<"same" | "change">("same");
  const [role, setRole] = useState<Role | "">("");
  const [shift, setShift] = useState("");
  const [zone, setZone] = useState(NO_ZONE);
  const [done, setDone] = useState(false);
  const firstZone = startZone(shown.targets);
  useLayoutEffect(() => {
    if (open) {
      setMode("same");
      setRole("");
      setShift("");
      setZone(firstZone);
      setDone(false);
    }
    // Only when it opens: the targets are a new list on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // Another pick: start from its own zones.
  const pickKey = scopes?.picked.join();
  useLayoutEffect(() => {
    if (open) setZone(firstZone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickKey]);

  const roles = [...new Set(shown.targets.map((t) => t.role))];
  const change = mode === "change" && role && shift ? { role, shift } : null;
  const newRole = mode === "change" && role ? role : undefined;
  const choices =
    zones && shown.variant !== "place"
      ? zoneOptions(
          zones,
          shown.targets.map((t) => newRole ?? t.role),
        )
      : null;
  // With a new role for everyone, their own suggested zones no longer apply.
  const ownZone = firstZone === OWN_ZONE && mode === "same";
  const pick = zone === OWN_ZONE && !ownZone ? NO_ZONE : zone;
  const zoneOk =
    !choices ||
    pick === NO_ZONE ||
    pick === OWN_ZONE ||
    choices.some((o) => o.value === pick && !o.disabled);
  // Frozen once approved: the groups have moved on by then.
  const zoneName = choices ? zones?.find((g) => g.id === pick)?.zone : undefined;
  const ready = (mode === "same" || change !== null) && zoneOk;
  const flagged = shown.targets.filter((t) => t.c.headsUp).length;
  const ai = shown.variant !== "approve";
  const place = shown.variant === "place";
  // What will happen, with the zone chosen here.
  const going =
    choices && pick !== OWN_ZONE
      ? shown.targets.map((t) => ({ ...t, zone: zoneName, noZone: pick === NO_ZONE }))
      : shown.targets;
  const noZone = n > 0 && going.every((t) => t.noZone);
  const low = place ? 0 : shown.targets.filter((t) => (t.c.score ?? 0) < READY_SCORE).length;
  const zoneField = choices && (
    <Select
      label="Zone"
      showLabel
      value={zoneOk ? pick : ""}
      options={[
        ...(ownZone ? [{ value: OWN_ZONE, label: "Suggested zones" }] : []),
        ...choices,
        { value: NO_ZONE, label: laterLabel },
      ]}
      onChange={setZone}
    />
  );
  // The title names the role, and for people getting a zone the zone, when there is only one. The
  // chips under it split several; the Zone field says the rest. Each thing once.
  const zoneNames = [...new Set(shown.targets.map((t) => t.zone))];
  const people = place ? crew : applicants;
  const who = roles.length === 1 ? people(n).replace(" ", ` ${roles[0]} `) : people(n);
  const title = pickFrom
    ? place
      ? "Assign all"
      : "Accept all"
    : n === 0
      ? place
        ? "Assign crew to zones?"
        : "Accept applicants?"
      : place
        ? single
          ? `Assign to ${zoneNames[0] ?? "zone"}?`
          : pickFrom
            ? `Assign ${crew(n)}?`
            : `Assign ${who} to ${zoneNames.length === 1 ? zoneNames[0] : "their zones"}?`
        : single
          ? "Accept applicant?"
          : `Accept ${who}?`;
  const many = !single && n > 0;
  // Many people: a summary table and one plain line replace the description.
  const plainLine = place
    ? "They'll be notified after you assign. You can change zones later."
    : `${ACCEPT_NOTICE} You can change roles later.`;
  const description = many
    ? undefined
    : place
      ? "They'll be notified. You can change the zone later in Joined."
      : n > 0 && shown.targets.every((t) => t.noRole)
        ? `${n === 1 ? "This applicant doesn't" : "These applicants don't"} fit any open role. They'll move to Joined, where you can change their role. ${ACCEPT_NOTICE}`
        : `They'll move to Joined. You can change their role and zone there. ${ACCEPT_NOTICE}`;

  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone={ai ? "ai" : "neutral"}
      title={title}
      lead={
        single ? (
          <div className="flex flex-col gap-3">
            <ProfileCard
              name={single.c.name}
              sub={`${place ? "Role" : "Requested role"}: ${single.role}${single.shift ? ` · ${single.shift}` : ""}${choices ? "" : single.zone ? ` · ${single.zone}` : noZone ? " · No zone" : ""}`}
            />
            {single.c.headsUp && <HeadsUpNote>{single.c.headsUp}</HeadsUpNote>}
          </div>
        ) : undefined
      }
      medium={many || !!pickFrom}
      description={description}
      confirmLabel={`${place ? "Assign" : "Accept"}${pickFrom ? ` ${n}` : ""}`}
      confirmOff={
        n === 0
          ? `Choose who to ${place ? "assign" : "accept"}`
          : ready
            ? undefined
            : zoneOk
              ? "Pick a role and a shift first"
              : "Pick a zone with open places"
      }
      onConfirm={() => {
        onApprove(
          change,
          !choices || pick === OWN_ZONE ? undefined : pick === NO_ZONE ? null : pick,
        );
        setDone(true);
        fireConfetti();
      }}
      success={
        !done
          ? null
          : place
            ? {
                title: `${crew(n)} placed in zones`,
                text: "They've been notified of their zone.",
              }
            : {
                title: `${applicants(n)} accepted`,
                text: `${n === 1 ? "Contract" : "Contracts"} sent. ${zoneName ? `Now in ${zoneName}.` : "Now in Joined."}`,
              }
      }
    >
      {(pickFrom || many || shown.allowChange || choices) && (
        <div className="flex flex-col gap-4">
          {pickFrom && (
            <div className="flex flex-col gap-4">
              <p className="text-center text-[21px] font-semibold leading-7 text-[#121212]">
                {n === 0
                  ? place
                    ? "Choose who to assign"
                    : "Choose who to accept"
                  : place
                    ? `${crew(n)} will be assigned`
                    : `${applicants(n)} will be accepted`}
              </p>
              <ScopeField
                label={place ? "Crew" : "Applicants"}
                scopes={pickFrom}
                empty={place ? "Nothing to assign here" : "Nothing to accept here"}
              />
            </div>
          )}
          {many && <Summary targets={going} />}
          {!single && flagged + low > 0 && (
            <HeadsUpNote plain>
              {low > 0 && `${low} of them ${low === 1 ? "scores" : "score"} below ${READY_SCORE}. `}
              {flagged > 0 &&
                `${flagged} of them ${flagged === 1 ? "has" : "have"} something to check, like an expired document.`}
            </HeadsUpNote>
          )}
          {shown.allowChange && (
            <div className="flex flex-col gap-3" role="radiogroup">
              {(
                [
                  ["same", "Keep requested role"],
                  ["change", "Change role"],
                ] as const
              ).map(([v, label]) => (
                <label key={v} className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="radio"
                    name="approve-mode"
                    checked={mode === v}
                    onChange={() => setMode(v)}
                    className="h-4 w-4 accent-primary"
                  />
                  <span className={mode === v ? "text-foreground" : "text-neutral-muted"}>
                    {label}
                  </span>
                </label>
              ))}
            </div>
          )}
          {mode === "change" && (
            <RoleFields
              from={roles}
              role={role}
              shift={shift}
              onRole={setRole}
              onShift={setShift}
              zoneField={zoneField}
              zone={zoneOk ? zoneName : undefined}
            />
          )}
          {mode === "same" && !pickFrom && zoneField}
          {many && <p className="text-sm text-neutral-muted">{plainLine}</p>}
        </div>
      )}
    </PopupModal>
  );
}

/**
 * Who will be accepted or assigned, as a table: Zone | Role | Shift | Count, grouped under each
 * zone with its subtotal, and the total at the bottom. Without zones: Role | Shift | Count.
 */
function Summary({ targets }: { targets: ApproveTarget[] }) {
  const byZone = targets.some((t) => t.zone);
  const groups = summarize(
    targets.map((t) => ({
      zone: t.zone,
      role: t.role,
      shift: t.shift ?? t.c.shift ?? applicantMeta(t.c.id, t.c.score).shift,
    })),
  );
  // All closed at first; one open at a time.
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="divide-y divide-[#EAECF0] overflow-hidden rounded-xl border border-[#EAECF0] text-left">
      {groups.map((g) => {
        const isOpen = open === g.key;
        return (
          <li key={g.key}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : g.key)}
              className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-[#FAF9FF]"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-[#121212]">
                  {byZone ? g.name : <RoleName role={g.name} />}
                </span>
                <span className="block truncate text-xs text-neutral-muted">
                  {summaryLine(g, byZone)}
                </span>
              </span>
              <span className="text-sm font-semibold tabular-nums text-[#121212]">{g.n}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-neutral-muted transition-transform duration-200",
                  isOpen && "rotate-180",
                )}
              />
            </button>
            {isOpen && (
              <ul className="flex flex-col gap-2 bg-[#FAF9FF] px-3 pb-3 pt-1">
                {g.lines.map((l) => (
                  <li
                    key={`${l.role}|${l.shift}`}
                    className="flex items-center gap-3 pr-7 text-sm text-[#344054]"
                  >
                    <span className="flex-1">
                      <RoleName role={l.role} />
                      <span className="text-neutral-muted"> · {l.shift}</span>
                    </span>
                    <span className="tabular-nums">{l.n}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Role and shift pickers, then a summary of the change once both are chosen. */
function RoleFields({
  from,
  role,
  shift,
  onRole,
  onShift,
  zoneField,
  zone,
}: {
  from: Role[];
  role: Role | "";
  shift: string;
  onRole: (r: Role) => void;
  onShift: (s: string) => void;
  /** The zone picker, after role and shift. */
  zoneField?: ReactNode;
  /** Its choice, for the summary. */
  zone?: string | null | undefined;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Select
        label="Select role"
        value={role}
        options={ROLES}
        onChange={(v) => onRole(v as Role)}
      />
      <Select label="Select shift" value={shift} options={SHIFTS} onChange={onShift} />
      {zoneField}
      {role && shift && (
        <div className="rounded-xl bg-primary-subtle/70 p-3">
          <p className="flex flex-wrap items-center gap-2 font-medium">
            {from.length === 1 ? from[0] : "Current roles"}
            <ChevronRight className="h-4 w-4 text-neutral-muted" /> {role}
            <span>
              · {shift} {zone && ` · ${zone}`}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}

/** Joined > Edit role: the same role and shift fields, for people who were already accepted. */
export function EditRoleDialog({
  open,
  count,
  roles,
  onClose,
  onSave,
}: {
  open: boolean;
  count: number;
  roles: Role[];
  onClose: () => void;
  onSave: (change: RoleChange) => void;
}) {
  const [role, setRole] = useState<Role | "">("");
  const [shift, setShift] = useState("");
  const reset = () => {
    setRole("");
    setShift("");
  };
  return (
    <PopupModal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title={`Change role for ${crew(count)}`}
      description="Anyone whose zone doesn't need the new role becomes unassigned."
      confirmLabel="Save"
      confirmOff={role && shift ? undefined : "Pick a role and a shift first"}
      onConfirm={() => {
        if (!role) return;
        onSave({ role, shift });
        reset();
      }}
    >
      <RoleFields
        from={[...new Set(roles)]}
        role={role}
        shift={shift}
        onRole={setRole}
        onShift={setShift}
      />
    </PopupModal>
  );
}

export interface Placement {
  groupId: string;
  role: Role;
  shift: string;
}

/** Who "Edit suggestion" is about. groupId: the suggested zone, if there is one. */
export interface PlacementTarget {
  c: Candidate;
  role: Role;
  shift?: string | undefined;
  groupId?: string | undefined;
}

/** Joined split: change where the AI put someone. Saving also confirms them. */
export function EditPlacementDialog({
  target,
  groups,
  onClose,
  onSave,
}: {
  /** null closes the pop-up. */
  target: PlacementTarget | null;
  groups: ZoneGroup[];
  onClose: () => void;
  onSave: (to: Placement) => void;
}) {
  const last = useRef(target);
  if (target) last.current = target;
  const shown = last.current;
  const open = target !== null;
  const [zone, setZone] = useState("");
  const [role, setRole] = useState<Role>("Usher");
  const [shift, setShift] = useState("");
  const [done, setDone] = useState(false);
  useLayoutEffect(() => {
    if (!target) return;
    setZone(target.groupId ?? "");
    setRole(target.role);
    setShift(target.shift ?? target.c.shift ?? applicantMeta(target.c.id, target.c.score).shift);
    setDone(false);
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!shown) return null;
  const options = zoneOptions(groups, [role]);
  const zoneOk = options.some((o) => o.value === zone && !o.disabled);
  const nameOf = (id: string | undefined) => groups.find((g) => g.id === id)?.zone;
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      title="Edit suggestion"
      lead={
        <ProfileCard
          name={shown.c.name}
          sub={`Role: ${shown.role}${shown.shift ? ` · ${shown.shift}` : ""} · ${shown.groupId ? `Suggested: ${nameOf(shown.groupId)}` : "No zone"}`}
        />
      }
      description="They'll be notified of their zone, role and shift."
      confirmLabel="Assign"
      confirmOff={zoneOk && shift ? undefined : "Pick a zone with open places and a shift"}
      onConfirm={() => {
        onSave({ groupId: zone, role, shift });
        setDone(true);
        fireConfetti();
      }}
      success={
        done
          ? {
              title: `${shown.c.name} placed in ${nameOf(zone)}`,
              text: `${role} · ${shift}`,
            }
          : null
      }
    >
      <div className="flex flex-col gap-4">
        <Select
          label="Zone"
          showLabel
          value={zoneOk ? zone : ""}
          options={options}
          onChange={setZone}
        />
        <Select
          label="Role"
          showLabel
          value={role}
          options={ROLES}
          onChange={(v) => setRole(v as Role)}
        />
        <Select label="Shift" showLabel value={shift} options={SHIFTS} onChange={setShift} />
      </div>
    </PopupModal>
  );
}
