import { ALL, pickedCount, type Scopes } from "./scopes";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RoleName } from "./RoleName";
import { ACCEPT_NOTICE } from "@/lib/crew-match/notify";
import { ChevronRight } from "lucide-react";
import { summarize, summaryKey, summaryLine } from "@/lib/crew-match/summary";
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
import { applicantMeta } from "@/lib/crew-match/score";
import { Select, type Option } from "./Select";
import { acceptWords, type AcceptMode } from "@/lib/crew-match/accept-mode";
import { OptionGroup, OptionRadio } from "@/components/ui/option-radio";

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
  onApprove: (
    change: RoleChange | null,
    zone: string | null | undefined,
    kept: boolean[],
    /** Zone flows: "assign" joins them with a zone, "accept" without one. */
    mode: AcceptMode,
  ) => void;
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
  const last2 = last.current;
  // Accept all / Assign all: a role (or a zone's role) can be unchecked to leave it out this time.
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const byZone = last2.targets.some((t) => t.zone);
  // Accepting people the AI suggested for a zone: "Accept and assign" (the default) or "Accept",
  // which joins them without a zone and lists them by role instead.
  const [acceptMode, setAcceptMode] = useState<AcceptMode>("assign");
  const zoneFlow = byZone && last2.variant !== "place";
  const assigning = zoneFlow && acceptMode === "assign";
  const listByZone = zoneFlow ? assigning : byZone;
  const keys = last2.targets.map((t) =>
    summaryKey({ zone: t.zone, role: t.role, shift: shiftOfTarget(t) }, listByZone),
  );
  const kept = last2.targets.map((_, i) => !pickFrom || !skip.has(keys[i]!));
  const shown = { ...last2, targets: last2.targets.filter((_, i) => kept[i]) };
  const n = shown.targets.length;
  // Accept all keeps its summary even when only one person is left checked.
  // Assign all in the zone split: one "Crew" field picks who, everyone goes to their suggested zone.
  const crewPick = !!pickFrom && last2.variant === "place";
  const checking = !!pickFrom && (crewPick || last2.targets.length > 1);
  const single = n === 1 && !checking ? shown.targets[0] : undefined;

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
      setSkip(new Set());
      setAcceptMode("assign");
    }
    // Only when it opens: the targets are a new list on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // Another pick: start from its own zones.
  const pickKey = scopes?.picked.join();
  useLayoutEffect(() => {
    if (open) {
      setZone(firstZone);
      setSkip(new Set());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickKey]);

  const roles = [...new Set(shown.targets.map((t) => t.role))];
  const change = mode === "change" && role && shift ? { role, shift } : null;
  const newRole = mode === "change" && role ? role : undefined;
  const choices =
    zones && shown.variant !== "place" && !(zoneFlow && !assigning)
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
  const about = checking ? last2.targets : shown.targets;
  const flagged = about.filter((t) => t.c.headsUp).length;
  const place = shown.variant === "place";
  // What will happen, with the zone chosen here.
  const going =
    choices && pick !== OWN_ZONE
      ? shown.targets.map((t) => ({ ...t, zone: zoneName, noZone: pick === NO_ZONE }))
      : shown.targets;
  const noZone = n > 0 && going.every((t) => t.noZone);
  const zoneField = choices && (
    <Select
      label="Zone"
      // Under "Accept and assign to zones", the group's own "Zone" label already names it.
      showLabel={!zoneFlow}
      value={zoneOk ? pick : ""}
      options={[
        ...(ownZone ? [{ value: OWN_ZONE, label: "Suggested zones" }] : []),
        ...choices,
        // In the zone flows "Accept" is the way to join without a zone.
        ...(zoneFlow ? [] : [{ value: NO_ZONE, label: laterLabel }]),
      ]}
      onChange={setZone}
    />
  );
  // The title names the role, and for people getting a zone the zone, when there is only one. The
  // chips under it split several; the Zone field says the rest. Each thing once.
  const zoneNames = [...new Set(shown.targets.map((t) => t.zone))];
  const people = place ? crew : applicants;
  const who = roles.length === 1 ? people(n).replace(" ", ` ${roles[0]} `) : people(n);
  // Accept all / Assign all: the count is in the title, as in the Figma pop-ups.
  const title = pickFrom
    ? n === 0
      ? place
        ? "Assign all"
        : "Accept all"
      : place
        ? `Assign ${crew(n)}?`
        : `Accept ${applicants(n)}?`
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
  const many = !single && n > 0 && !checking;
  // Many people: one short line as the description, then the summary.
  const words = acceptWords(assigning ? "assign" : "accept", n);
  const verb = place ? "Assign" : words.verb;
  const plainLine = place
    ? "They'll be notified after you assign. You can change zones later."
    : `${ACCEPT_NOTICE} You can change roles later.`;
  const description = many
    ? plainLine
    : place
      ? "They'll be notified. You can change the zone later in Joined."
      : n > 0 && shown.targets.every((t) => t.noRole)
        ? `${n === 1 ? "This applicant doesn't" : "These applicants don't"} fit any open role. They'll move to Joined, where you can change their role. ${ACCEPT_NOTICE}`
        : `They'll move to Joined. You can change their role and zone there. ${ACCEPT_NOTICE}`;

  return (
    <PopupModal
      open={open}
      onClose={onClose}
      // Accepting is a confirmation, not an AI step: the normal pop-up.
      tone="neutral"
      title={title}
      lead={
        single ? (
          <div className="flex flex-col gap-3">
            <ProfileCard
              name={single.c.name}
              sub={`${place ? "" : "Requested role: "}${single.role}${single.shift ? ` · ${single.shift}` : ""}${choices ? "" : single.zone ? ` · ${single.zone}` : noZone ? " · No zone" : ""}`}
            />
            {single.c.headsUp && <HeadsUpNote>{single.c.headsUp}</HeadsUpNote>}
          </div>
        ) : undefined
      }
      medium={many || !!pickFrom}
      description={description}
      confirmLabel={`${verb}${pickFrom ? ` ${n}` : ""}`}
      confirmOff={
        n === 0
          ? crewPick
            ? "No one is suggested here"
            : pickFrom && last2.targets.length > 0
              ? zoneFlow
                ? words.none
                : `Select at least one ${byZone ? "zone" : "role"}`
              : `Choose who to ${place ? "assign" : "accept"}`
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
          kept,
          zoneFlow && !assigning ? "accept" : "assign",
        );
        if (place) onClose();
        else {
          setDone(true);
          fireConfetti();
        }
      }}
      // Accepting: the success pop-up, until Done. Assigning: the toast says it.
      success={
        !done || place
          ? null
          : {
              title: n === 1 ? "Applicant Accepted" : "Applicants Accepted",
              text: `${single ? `${single.c.name} was` : `${applicants(n)} were`} accepted${
                (zoneFlow ? assigning : !!zoneName)
                  ? ` and assigned to ${zoneName ?? "zones"}.`
                  : zoneFlow
                    ? ". Assign them to zones in Joined."
                    : ". They're in Joined."
              } They've been notified.`,
            }
      }
    >
      {(pickFrom || many || shown.allowChange || choices || zoneFlow) && (
        <div className="flex flex-col gap-4">
          {zoneFlow && (
            <AcceptModes
              value={acceptMode}
              onChange={(m) => {
                setAcceptMode(m);
                // Everyone is checked again, so the total stays the same.
                setSkip(new Set());
              }}
            >
              {!pickFrom && zoneField}
            </AcceptModes>
          )}
          {crewPick && pickFrom && (
            <>
              <Select
                label="Crew"
                showLabel
                value={pickFrom.picked[0] ?? ""}
                options={pickFrom.list.map((x) => ({ value: x.key, label: x.short }))}
                onChange={(k) => pickFrom.onPick([k])}
              />
              {n > 0 && pickFrom.picked[0] === ALL && (pickFrom.left ?? 0) > 0 && (
                <p className="text-sm leading-5 text-[#64748B]">
                  {`${pickFrom.left} not assigned because they have no suggested zone.`}
                </p>
              )}
              {n === 0 && (
                <p className="text-sm leading-5 text-[#64748B]">
                  {`No one is suggested for ${pickFrom.list.find((x) => x.key === pickFrom.picked[0])?.short ?? "this group"}.`}
                </p>
              )}
            </>
          )}
          {checking && !crewPick && (
            // Its own titled group, like Zone and Role.
            <div className={cn("flex flex-col text-left", zoneFlow && "mt-2")}>
              <span className="mb-2 text-sm font-medium leading-5 text-[#64748B]">
                {(zoneFlow ? assigning : byZone) ? "Zones" : "Roles"}
              </span>
              <Summary
                // Accept: listed by role and shift, as zones don't matter here.
                targets={
                  zoneFlow && !assigning
                    ? last2.targets.map((t) => ({ ...t, zone: undefined }))
                    : last2.targets
                }
                place={place}
                skip={skip}
                onSkip={setSkip}
                // Zone flows: no "All suggested" row; everyone starts checked. A fixed height, so
                // switching between zones and roles doesn't move the pop-up.
                plain={zoneFlow || place}
              />
            </div>
          )}
          {shown.allowChange && (
            <div className={cn(zoneFlow && "mt-2")}>
              <OptionGroup label="Role">
                <OptionRadio
                  name="approve-mode"
                  checked={mode === "same"}
                  onChange={() => setMode("same")}
                  label="Keep requested role"
                  help="Keep the role they applied for."
                />
                <OptionRadio
                  name="approve-mode"
                  checked={mode === "change"}
                  onChange={() => setMode("change")}
                  label="Change role"
                  help="Pick another role and shift."
                >
                  <RoleFields
                    from={roles}
                    role={role}
                    shift={shift}
                    onRole={setRole}
                    onShift={setShift}
                    disabled={mode !== "change"}
                    zone={zoneOk ? zoneName : undefined}
                  />
                </OptionRadio>
              </OptionGroup>
            </div>
          )}
          {/* Zone flows show the zone under "Accept and assign to zones". */}
          {!zoneFlow && !pickFrom && zoneField}
          {/* Notes last, just above the buttons: they read as the check before you confirm. */}
          {/* About everyone listed, so it doesn't come and go while ticking. */}
          {!single && flagged > 0 && (
            <HeadsUpNote plain>
              {`${flagged} of them ${flagged === 1 ? "has" : "have"} something to check, like an expired document.`}
            </HeadsUpNote>
          )}
        </div>
      )}
    </PopupModal>
  );
}

/** The shift a person is counted under. */
const shiftOfTarget = (t: ApproveTarget) =>
  t.shift ?? t.c.shift ?? applicantMeta(t.c.id, t.c.score).shift;

/**
 * Who will be accepted or assigned. With onSkip (Accept all / Assign all) it's a list with one
 * checkbox per zone, or per role without zones, all checked at first: unchecking one leaves those
 * people where they are this time. The roles show as one plain line under each zone. Without it,
 * it's plain text: "Zone 1 · Usher · Morning · 12 applicants".
 */
function Summary({
  targets,
  place = false,
  skip,
  onSkip,
  plain = false,
}: {
  targets: ApproveTarget[];
  place?: boolean;
  skip?: Set<string>;
  onSkip?: (s: Set<string>) => void;
  /** No "All" row, and a fixed height. */
  plain?: boolean;
}) {
  const byZone = targets.some((t) => t.zone);
  const groups = summarize(
    targets.map((t) => ({ zone: t.zone, role: t.role, shift: shiftOfTarget(t) })),
  );
  if (!onSkip) {
    const who = place ? crew : applicants;
    return (
      <ul className="flex flex-col gap-1 text-left text-sm text-[#344054]">
        {groups.flatMap((g) =>
          g.lines.map((l) => (
            <li key={l.key}>
              {byZone && `${g.name} · `}
              <RoleName role={l.role} /> · {l.shift} · {who(l.n)}
            </li>
          )),
        )}
      </ul>
    );
  }
  const off = skip ?? new Set<string>();
  const toggle = (keys: string[], on: boolean) => {
    const next = new Set(off);
    for (const k of keys) {
      if (on) next.delete(k);
      else next.add(k);
    }
    onSkip(next);
  };
  // By zone, one row per zone; by role, one row per role and shift.
  const rows = byZone
    ? groups.map((g) => ({ ...g, title: g.name, sub: summaryLine(g, true, g.lines.length) }))
    : groups.flatMap((g) =>
        g.lines.map((l) => ({ key: l.key, n: l.n, lines: [l], title: g.name, sub: l.shift })),
      );
  const all = rows.flatMap((g) => g.lines.map((l) => l.key));
  const onCount = all.filter((k) => !off.has(k)).length;
  const total = groups.reduce((n, g) => n + g.n, 0);
  const who = place ? "crew" : "suggested";
  const row = "flex h-12 cursor-pointer items-center gap-3 px-3";
  return (
    <div className="overflow-hidden rounded-xl border border-[#EAECF0] text-left">
      {!plain && (
        <label className={cn(row, "border-b border-[#EAECF0] bg-[#F9FAFB]")}>
          <input
            type="checkbox"
            aria-label="Select all"
            ref={(el) => {
              if (el) el.indeterminate = onCount > 0 && onCount < all.length;
            }}
            checked={onCount === all.length}
            onChange={() => toggle(all, onCount < all.length)}
            className="h-4 w-4 shrink-0 accent-primary"
          />
          <span className="flex-1 text-sm font-medium text-[#121212]">All {who}</span>
          <span className="w-12 text-right text-sm font-semibold tabular-nums text-[#121212]">
            {total}
          </span>
        </label>
      )}
      {/* About six rows tall; a longer list scrolls inside, so the pop-up never changes size. */}
      <ul
        className={cn(
          "divide-y divide-[#EAECF0] overflow-y-auto",
          plain ? "h-[288px]" : "max-h-[288px]",
        )}
      >
        {rows.map((g) => {
          const keys = g.lines.map((l) => l.key);
          const on = keys.every((k) => !off.has(k));
          return (
            <li key={g.key}>
              <label className={row}>
                <input
                  type="checkbox"
                  aria-label={`${on ? "Skip" : "Include"} ${g.title}${byZone ? "" : ` · ${g.sub}`}`}
                  checked={on}
                  onChange={() => toggle(keys, !on)}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-sm font-medium leading-5 text-[#121212]",
                      !on && "text-neutral-muted",
                    )}
                  >
                    {byZone ? g.title : <RoleName role={g.title as Role} />}
                  </span>
                  <span className="block truncate text-xs leading-4 text-neutral-muted">
                    {g.sub}
                  </span>
                </span>
                <span
                  className={cn(
                    "w-12 text-right text-sm font-semibold tabular-nums text-[#121212]",
                    !on && "text-neutral-muted",
                  )}
                >
                  {g.n}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Accept and assign (the default) or Accept only, each with one muted line. */
function AcceptModes({
  value,
  onChange,
  children,
}: {
  value: AcceptMode;
  onChange: (m: AcceptMode) => void;
  /** The zone field, under "Accept and assign to zones". */
  children?: ReactNode;
}) {
  return (
    <OptionGroup label="Zone">
      <OptionRadio
        name="accept-mode"
        checked={value === "assign"}
        onChange={() => onChange("assign")}
        label="Accept and assign to zones"
        help="They join and get their zone now."
      >
        {value === "assign" ? children : undefined}
      </OptionRadio>
      <OptionRadio
        name="accept-mode"
        checked={value === "accept"}
        onChange={() => onChange("accept")}
        label="Accept only"
        help="They join without a zone. Assign them later in Joined."
      />
    </OptionGroup>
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
  disabled = false,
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
  /** Shown but off until its option is picked. */
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Select
        label="Select role"
        value={role}
        options={ROLES}
        onChange={(v) => onRole(v as Role)}
        disabled={disabled}
      />
      <Select
        label="Select shift"
        value={shift}
        options={SHIFTS}
        onChange={onShift}
        disabled={disabled}
      />
      {zoneField}
      {!disabled && role && shift && (
        <div>
          <p className="flex flex-wrap items-center gap-2 text-sm text-[#344054]">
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
const NO_ZONE_PICK = "__no-zone";

export function EditPlacementDialog({
  target,
  groups,
  onClose,
  onSave,
  onNoZone,
}: {
  /** null closes the pop-up. */
  target: PlacementTarget | null;
  groups: ZoneGroup[];
  onClose: () => void;
  onSave: (to: Placement) => void;
  /** "No zone", the last choice in Zone: they leave the suggestions, without a zone. */
  onNoZone?: () => void;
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
  const options = [
    ...zoneOptions(groups, [role]),
    ...(onNoZone ? [{ value: NO_ZONE_PICK, label: "No zone" }] : []),
  ];
  const noZone = zone === NO_ZONE_PICK;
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
          sub={`${shown.role}${shown.shift ? ` · ${shown.shift}` : ""} · ${shown.groupId ? `Suggested for ${nameOf(shown.groupId)}` : "No zone"}`}
        />
      }
      description="They'll be notified of their zone, role and shift."
      confirmLabel="Assign"
      confirmOff={
        noZone || (zoneOk && shift) ? undefined : "Pick a zone with open places and a shift"
      }
      onConfirm={() => {
        if (noZone) onNoZone?.();
        else onSave({ groupId: zone, role, shift });
        onClose();
      }}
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
