import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { PopupModal, ProfileCard } from "@/components/ui/popup-modal";
import { HeadsUpNote } from "@/components/admin/TierChip";
import { fireConfetti } from "@/lib/confetti";
import {
  LOW_SCORE,
  ROLES,
  SHIFTS,
  isLowScore,
  openSlots,
  type Candidate,
  type Role,
  type ZoneGroup,
} from "@/lib/crew-match/data";
import { applicantMeta } from "@/lib/crew-match/score";
import { Select, type Option } from "./Select";

export interface ApproveTarget {
  c: Candidate;
  role: Role;
  /** Zone name, when this person is going straight into a zone. */
  zone?: string | undefined;
  /** Id of that zone: what the zone picker starts on. */
  groupId?: string | undefined;
  /** No zone has a place for them: they join without one. */
  noZone?: boolean | undefined;
}

export type RoleChange = { role: Role; shift: string };

interface Props {
  /** Who is being approved; empty closes the pop-up. One person shows their card, more shows a count. */
  targets: ApproveTarget[];
  /**
   * approve: the Figma "Approve Request" pop-up. accept: the AI confirmation ("Accept 12 applicants?").
   * place: the AI confirmation for people who already joined and are getting a zone.
   */
  variant?: "approve" | "accept" | "place";
  /** Offer "Change role before approving". Always on for approve. */
  allowChange?: boolean;
  /** The zones to choose from. Starts on the zone the people are shown in, if there is one. */
  zones?: ZoneGroup[] | undefined;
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
        ? `room for all ${roles.length}`
        : `no room for all ${roles.length}`
      : !g.roles.some((r) => r.role === only)
        ? `no ${only} needed`
        : open === 0
          ? "full"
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

const people = (n: number) => `${n} applicant${n === 1 ? "" : "s"}`;

/** Every accept goes through here: one review pop-up, then the same success moment. */
export function ApproveDialog({
  targets,
  variant = "approve",
  allowChange = variant === "approve",
  zones,
  onClose,
  onApprove,
}: Props) {
  const open = targets.length > 0;
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef({ targets, variant, allowChange });
  if (open) last.current = { targets, variant, allowChange };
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
  const low = shown.targets.filter((t) => isLowScore(t.c)).length;
  const zoneField = choices && (
    <Select
      label="Zone"
      showLabel
      value={zoneOk ? pick : ""}
      options={[
        ...(ownZone ? [{ value: OWN_ZONE, label: "Each person's suggested zone" }] : []),
        ...choices,
        { value: NO_ZONE, label: "No zone yet" },
      ]}
      onChange={setZone}
    />
  );
  const title = place
    ? `Confirm zones for ${people(n)}?`
    : ai
      ? `Accept ${people(n)}${noZone ? " without a zone" : ""}?`
      : "Approve Request";
  const description = place
    ? "They'll be notified of their zone. You can still change it in the Joined list."
    : noZone && ai
      ? "They'll move to the Joined list without a zone. You can assign one there later."
      : ai
        ? "They'll move to the Joined list. You can still edit their role and zone there."
        : single
          ? "This action requires your attention. Please review the details before proceeding."
          : "This action will apply to all selected applicants.";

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
              sub={`${place ? "Role" : "Requested Role"}: ${single.role}${choices ? "" : single.zone ? ` · ${single.zone}` : noZone ? " · No zone" : ""}`}
            />
            {single.c.headsUp && <HeadsUpNote>{single.c.headsUp}</HeadsUpNote>}
          </div>
        ) : ai ? (
          <Breakdown targets={going} verb={place ? "placed" : "accepted"} />
        ) : (
          <p className="text-center">You are about to approve {n} selected applicants.</p>
        )
      }
      description={description}
      confirmLabel={place ? "Confirm" : ai ? "Accept" : "Approve"}
      confirmDisabled={!ready}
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
                title: `${people(n)} placed in zones.`,
                text: "They've been notified of their zone.",
              }
            : {
                title: `${people(n)} accepted. ${n === 1 ? "Contract" : "Contracts"} sent.`,
                text: zoneName
                  ? `They're now in the Joined list, in ${zoneName}.`
                  : noZone
                    ? "They're now in the Joined list, without a zone."
                    : "They're now in the Joined list.",
              }
      }
    >
      {(shown.allowChange || choices || (!single && (flagged > 0 || (ai && low > 0)))) && (
        <div className="flex flex-col gap-4">
          {!single && flagged > 0 && (
            <HeadsUpNote>
              {flagged} of them {flagged === 1 ? "has" : "have"} something to check, like an expired
              document.
            </HeadsUpNote>
          )}
          {!single && ai && low > 0 && (
            <HeadsUpNote>
              {low} of them {low === 1 ? "scores" : "score"} below {LOW_SCORE}%.
            </HeadsUpNote>
          )}
          {shown.allowChange && (
            <div className="flex flex-col gap-3" role="radiogroup">
              {(
                [
                  ["same", `${ai ? "Accept" : "Approve"} with current role`],
                  ["change", `Change role before ${ai ? "accepting" : "approving"}`],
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
              count={n}
              role={role}
              shift={shift}
              onRole={setRole}
              onShift={setShift}
              zoneField={zoneField}
              zone={zoneOk ? zoneName : undefined}
            />
          )}
          {mode === "same" && zoneField}
        </div>
      )}
    </PopupModal>
  );
}

const MAX_CHIPS = 6;

/** One plain sentence, plus read-only chips when several roles or zones are involved. */
function Breakdown({ targets, verb }: { targets: ApproveTarget[]; verb: string }) {
  const roles = new Set(targets.map((t) => t.role));
  const zones = new Set(targets.flatMap((t) => (t.zone ? [t.zone] : [])));
  const without = targets.filter((t) => t.noZone).length;
  const mixed = without > 0 && without < targets.length;
  const tally = (label: (t: ApproveTarget) => string) => {
    const counts = new Map<string, number>();
    for (const t of targets) counts.set(label(t), (counts.get(label(t)) ?? 0) + 1);
    return [...counts];
  };
  // The sentence already names a single zone. Too many zone and role pairs: one chip per zone.
  let chips = tally((t) =>
    zones.size > 1 || mixed ? `${t.zone ?? "No zone"} · ${t.role}` : t.role,
  );
  if ((zones.size > 1 || mixed) && chips.length > MAX_CHIPS)
    chips = tally((t) => t.zone ?? "No zone");
  const who = roles.size === 1 ? `${[...roles][0]} applicants` : "applicants";
  const where = mixed
    ? `, ${without} of them without a zone`
    : without > 0
      ? " without a zone"
      : zones.size === 1
        ? ` into ${[...zones][0]}`
        : "";
  const across = [
    roles.size > 1 && `${roles.size} roles`,
    zones.size > 1 && `${zones.size} zones`,
  ].filter(Boolean);
  return (
    <div className="text-center">
      <p>
        {targets.length} {who} will be {verb}
        {where}
        {!mixed && across.length > 0 && ` across ${across.join(" and ")}`}.
      </p>
      {chips.length > 1 && (
        <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
          {chips.slice(0, MAX_CHIPS).map(([label, count]) => (
            <li
              key={label}
              className="rounded-pill bg-[#F4F0FF] px-2.5 py-1 text-xs font-medium text-primary-hover"
            >
              {label} · {count}
            </li>
          ))}
          {chips.length > MAX_CHIPS && (
            <li className="px-1 py-1 text-xs font-medium text-neutral-muted">
              +{chips.length - MAX_CHIPS} more
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

/** Role and shift pickers, then a summary of the change once both are chosen. */
function RoleFields({
  from,
  count,
  role,
  shift,
  onRole,
  onShift,
  zoneField,
  zone,
}: {
  from: Role[];
  count: number;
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
        label="Select Role"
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
              --{shift} Shift--{zone && ` · ${zone}`}
            </span>
          </p>
          <p className="mt-1 text-neutral-muted">
            {count === 1 ? "Applicant" : "Applicants"} will be notified of the role &amp; shift
            changes.
          </p>
        </div>
      )}
    </div>
  );
}

/** Joined > Edit Role: the same role and shift fields, for people who were already accepted. */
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
      title="Edit Role"
      lead={<p className="text-center">You are about to change the role of {people(count)}.</p>}
      description="If their zone doesn't need the new role, they stay in Joined without a zone."
      confirmLabel="Save"
      confirmDisabled={!role || !shift}
      onConfirm={() => {
        if (!role) return;
        onSave({ role, shift });
        reset();
      }}
    >
      <RoleFields
        from={[...new Set(roles)]}
        count={count}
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

/** Who "Edit placement" is about. groupId: the suggested zone, if there is one. */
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
    setShift(target.shift ?? applicantMeta(target.c.id, target.c.score).shift);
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
      title="Edit placement"
      lead={
        <ProfileCard
          name={shown.c.name}
          sub={`Role: ${shown.role} · ${shown.groupId ? `Suggested: ${nameOf(shown.groupId)}` : "No zone"}`}
        />
      }
      description="They'll be notified of their zone, role and shift."
      confirmLabel="Confirm with changes"
      confirmDisabled={!zoneOk || !shift}
      onConfirm={() => {
        onSave({ groupId: zone, role, shift });
        setDone(true);
        fireConfetti();
      }}
      success={
        done
          ? {
              title: `${shown.c.name} placed in ${nameOf(zone)}.`,
              text: `${role} · ${shift} shift`,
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
