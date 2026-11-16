import { useState } from "react";
import { Check } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { FullBadge } from "@/components/admin/FullBadge";
import { cn } from "@/lib/utils";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import {
  canPass, canPlaceInto, formatScoredAgo, isShortWithNoApplicants, suggestionsFor, initials, isZoneFull, openSlots, readyIds, sortByCoverage, zoneOpen,
  type Candidate, type RoleGroup, type ZoneGroup,
} from "@/lib/crew-match/data";

interface Props {
  groups: ZoneGroup[];
  onPlace: (ids: string[]) => void;
  onPass: (id: string, reason: string) => void;
  onConfirm: (roleId: string) => void;
  onOverride: (id: string, note: string) => void;
  onPlaceAs: (picks: { id: string; roleId: string }[]) => void;
}

export function QueueTab({ groups, onPlace, onPass, onConfirm, onOverride, onPlaceAs }: Props) {
  if (groups.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-surface border border-dashed border-border text-sm text-neutral-subtle">
        Queue is clear
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {sortByCoverage(groups).map((g) => (
        <section key={g.id} className="overflow-hidden rounded-card border border-border bg-card">
          <header className="flex items-center gap-3 border-b border-border px-5 py-3.5">
            <h2 className="text-base font-semibold">
              {g.zone} · {g.area} · <span className="text-neutral-muted">{zoneOpen(g)} open</span>
            </h2>
            {isZoneFull(g) && <FullBadge />}
          </header>
          <div className="divide-y divide-border">
            {g.roles.map((r) => (
              <RoleSection key={r.id} g={g} r={r} onPlaceAs={onPlaceAs} onPlace={onPlace} onPass={onPass} onOverride={onOverride} onConfirm={() => onConfirm(r.id)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function RoleSection({ g, r, onPlace, onPass, onOverride, onConfirm, onPlaceAs }: { g: ZoneGroup; r: RoleGroup; onPlaceAs: (picks: { id: string; roleId: string }[]) => void; onPlace: (ids: string[]) => void; onPass: (id: string, reason: string) => void; onOverride: (id: string, note: string) => void; onConfirm: () => void }) {
  const ready = readyIds(r);
  const [suggesting, setSuggesting] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const short = isShortWithNoApplicants(r);
  const suggestions = short ? suggestionsFor(g, r.id) : [];
  const pct = r.quota ? Math.min(r.filled / r.quota, 1) * 100 : 100;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-muted/50 px-5 py-3">
        <h3 className="text-sm font-semibold">{r.role} <span className="font-normal text-neutral-muted">({r.quota} needed)</span></h3>
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-24 overflow-hidden rounded-pill bg-neutral-border">
            <div className={cn("h-full rounded-pill", openSlots(r) === 0 ? "bg-success" : "bg-primary")} style={{ width: `${pct}%` }} />
          </div>
          <span className="text-xs text-neutral-muted">{Math.min(r.filled, r.quota)}/{r.quota} filled</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {ready.length > 0 && (
            <button type="button" onClick={() => onPlace(ready)} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover">
              Place All Ready ({ready.length})
            </button>
          )}
          {ready.length > 0 && (
            <button type="button" onClick={() => setReviewing((v) => !v)} aria-expanded={reviewing} className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              {reviewing ? "Close review" : "Review each"}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            aria-pressed={r.confirmed}
            title={r.confirmed ? "Click to undo confirmation" : "Confirm this roster"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
              r.confirmed ? "border-success bg-success-subtle text-success-hover" : "border-border text-neutral-muted hover:bg-muted hover:text-foreground",
            )}
          >
            <Check className="h-4 w-4" />
            {r.confirmed ? "Confirmed" : "Confirm"}
          </button>
        </div>
      </div>
      {reviewing && ready.length > 0 && (
        <BulkReview zone={g} home={r} ids={ready} onCancel={() => setReviewing(false)} onConfirm={(picks) => { setReviewing(false); onPlaceAs(picks); }} />
      )}
      {r.candidates.length === 0 && !short ? (
        <p className="px-5 py-3 text-sm text-neutral-subtle">No one waiting for this role</p>
      ) : r.candidates.length > 0 && (
        <ul className="divide-y divide-border">
          {r.candidates.map((c) => (
            <CandidateRow key={c.id} c={c} zone={g} home={r} target={r.id} locked={r.confirmed} canPlace={canPlaceInto(r)} onPlaceAs={(roleId) => onPlaceAs([{ id: c.id, roleId }])} onPass={(reason) => onPass(c.id, reason)} onOverride={(note) => onOverride(c.id, note)} />
          ))}
        </ul>
      )}
      {short && (
        <div className="px-5 py-3 text-sm">
          <span className="text-neutral-subtle">No more candidates for this role</span>
          {suggestions.length > 0 ? (
            <button type="button" onClick={() => setSuggesting((v) => !v)} className="ml-2 font-medium text-primary hover:underline">
              {suggesting ? "Hide suggestions" : "Suggest from other roles"}
            </button>
          ) : (
            <span className="ml-2 text-neutral-subtle">· none available in this zone</span>
          )}
          {suggesting && suggestions.length > 0 && (
            <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
              {suggestions.map(({ candidate: c, from }) => (
                <li key={c.id} className="px-4 py-3">
                  <button type="button" onClick={() => setPicked(picked === c.id ? null : c.id)} aria-expanded={picked === c.id} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-left">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">{initials(c.name)}</span>
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-neutral-subtle">Applied as {from.role}</span>
                    <span className="ml-auto"><TierChip c={c} /></span>
                  </button>
                  {picked === c.id && (
                    <PlacePanel c={c} zone={g} home={from} initialTarget={r.id} onCancel={() => setPicked(null)} onConfirm={(roleId) => { setPicked(null); onPlaceAs([{ id: c.id, roleId }]); }} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function CandidateRow({ c, zone, home, locked, canPlace, onPlaceAs, onPass, onOverride }: {
  c: Candidate; zone: ZoneGroup; home: RoleGroup; locked: boolean; canPlace: boolean;
  onPlaceAs: (roleId: string) => void; onPass?: (reason: string) => void; onOverride?: (note: string) => void;
}) {
  const [placing, setPlacing] = useState(false);
  // Place is offered while this role or any other role in the zone still has room.
  const anyRoom = canPlace || zone.roles.some((r) => r.id !== home.id && canPlaceInto(r));
  const [passing, setPassing] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const excluded = c.tier === "excluded";
  return (
    <li className={cn("px-5 py-3.5", excluded && "bg-muted")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-sm font-semibold", excluded ? "bg-neutral-border text-neutral-muted" : "bg-primary-subtle text-primary")}>
          {initials(c.name)}
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <div className={cn("text-sm font-medium", excluded && "text-neutral-muted")}>{c.name}</div>
          <p className={cn("text-sm", excluded ? "text-neutral-subtle" : "text-neutral-muted")}>{c.reason}</p>
          {c.overrideNote && <p className="mt-1 text-xs text-warning">Exclusion overridden: {c.overrideNote}</p>}
          <p className="mt-1 text-xs text-neutral-subtle">{formatScoredAgo(c.scoredMinutesAgo)}</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <TierChip c={c} />
          {!locked && canPass(c) && !passing && !placing && anyRoom && (
            <button type="button" onClick={() => setPlacing(true)} className="rounded-lg border border-primary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle">
              Place
            </button>
          )}
          {!locked && onPass && canPass(c) && !passing && !placing && (
            <button type="button" onClick={() => setPassing(true)} className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Reject
            </button>
          )}
          {!locked && onOverride && excluded && !overriding && (
            <button type="button" onClick={() => setOverriding(true)} className="rounded-lg border border-border bg-background px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
              Override
            </button>
          )}
        </div>
      </div>
      {placing && !locked && (
        <PlacePanel c={c} zone={zone} home={home} initialTarget={canPlace ? home.id : undefined} onCancel={() => setPlacing(false)} onConfirm={(roleId) => { setPlacing(false); onPlaceAs(roleId); }} />
      )}
      {passing && !locked && (
        <ReasonPrompt className="mt-3 pl-14" placeholder="Reason for rejecting (short reason)" confirmLabel="Confirm reject" onConfirm={(r) => onPass?.(r)} onCancel={() => setPassing(false)} />
      )}
      {overriding && onOverride && !locked && (
        <ReasonPrompt className="mt-3 pl-14" placeholder="Why override this exclusion?" confirmLabel="Move to Review" onConfirm={(n) => { setOverriding(false); onOverride(n); }} onCancel={() => setOverriding(false)} />
      )}
    </li>
  );
}

/** Roles someone can be placed into: their own (if it has room) plus any open, unconfirmed role in the same zone. */
function placeOptions(zone: ZoneGroup, home: RoleGroup) {
  return zone.roles.filter((r) => canPlaceInto(r));
}

function RoleSelect({ zone, home, value, onChange, label }: { zone: ZoneGroup; home: RoleGroup; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn("h-8 rounded-lg border bg-background px-2 text-sm outline-none focus:border-primary", value !== home.id ? "border-warning text-warning" : "border-border text-foreground")}
    >
      {placeOptions(zone, home).map((r) => <option key={r.id} value={r.id}>{r.role}{r.id === home.id ? " (applied)" : ""}</option>)}
    </select>
  );
}

/** The single reviewed Place step: choose the role (defaults to what they applied for), then confirm. */
function PlacePanel({ c, zone, home, initialTarget, onConfirm, onCancel }: { c: Candidate; zone: ZoneGroup; home: RoleGroup; initialTarget?: string | undefined; onConfirm: (roleId: string) => void; onCancel: () => void }) {
  const opts = placeOptions(zone, home);
  const [target, setTarget] = useState(initialTarget && opts.some((r) => r.id === initialTarget) ? initialTarget : opts[0]?.id ?? home.id);
  const t = zone.roles.find((r) => r.id === target);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-sm">
      <span>Place {c.name.split(" ")[0]} as</span>
      <RoleSelect zone={zone} home={home} value={target} onChange={setTarget} label={`Role for ${c.name}`} />
      {target !== home.id && t && (
        <span className="basis-full text-xs text-warning">Role override: fills a {t.role} slot. {home.role} keeps its open spot.</span>
      )}
      <div className="ml-auto flex items-center gap-2">
        <button type="button" onClick={() => onConfirm(target)} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
          {target === home.id ? "Confirm place" : `Confirm as ${t?.role}`}
        </button>
        <button type="button" onClick={onCancel} className="px-2 text-sm text-neutral-muted hover:text-foreground">Cancel</button>
      </div>
    </div>
  );
}

/** Place All Ready, opened per candidate: each Ready person gets their own role dropdown before one confirm. */
function BulkReview({ zone, home, ids, onConfirm, onCancel }: { zone: ZoneGroup; home: RoleGroup; ids: string[]; onConfirm: (picks: { id: string; roleId: string }[]) => void; onCancel: () => void }) {
  const people = ids.map((id) => home.candidates.find((c) => c.id === id)!).filter(Boolean);
  const [roles, setRoles] = useState<Record<string, string>>(() => Object.fromEntries(people.map((c) => [c.id, home.id])));
  return (
    <div className="border-b border-border px-5 py-3">
      <p className="mb-2 text-xs text-neutral-muted">Check each person's role, then place them together. Changing a role uses that role's slot instead.</p>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {people.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
            <span className="font-medium">{c.name}</span>
            <TierChip c={c} />
            <span className="ml-auto"><RoleSelect zone={zone} home={home} value={roles[c.id]!} onChange={(v) => setRoles((m) => ({ ...m, [c.id]: v }))} label={`Role for ${c.name}`} /></span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button type="button" onClick={onCancel} className="px-2 text-sm text-neutral-muted hover:text-foreground">Cancel</button>
        <button type="button" onClick={() => onConfirm(people.map((c) => ({ id: c.id, roleId: roles[c.id]! })))} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary-hover">
          Confirm place ({people.length})
        </button>
      </div>
    </div>
  );
}

function TierChip({ c }: { c: Candidate }) {
  const base = "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-medium whitespace-nowrap";
  const scan = <ScoringSpark className="h-3 w-3" />;
  if (c.tier === "ready") return <span className={cn(base, "bg-success-subtle text-success-hover")}>{scan}{c.score} · Ready</span>;
  if (c.tier === "review") return <span className={cn(base, "bg-warning-subtle text-warning")}>{scan}{c.score != null ? `${c.score} · ` : ""}Review</span>;
  return <span className={cn(base, "bg-neutral-border text-neutral-muted")}>Excluded</span>;
}
