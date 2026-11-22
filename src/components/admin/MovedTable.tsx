import { useState } from "react";
import { Search, SlidersHorizontal, Pencil, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReasonPrompt } from "@/components/admin/ReasonPrompt";
import { OverridePanel } from "@/components/admin/OverridePanel";
import { initials, SOURCE_LABEL, type MovedEntry, type ZoneGroup } from "@/lib/crew-match/data";

interface Props {
  entries: MovedEntry[];
  kind: "placed" | "rejected" | "removed";
  empty: string;
  onRemove?: (id: string, reason: string) => void;
  /** Override an "Excluded by AI" row into Review; omitted where overriding isn't allowed. */
  onOverride?: (id: string, roleId: string) => void;
  /** Live zones, used to show the override review panel. */
  groups?: ZoneGroup[];
}

const LAST_COL: Record<Props["kind"], string> = { placed: "Check-in", rejected: "Rejection Reason", removed: "Removal Reason" };
const DEFAULT_TAGS = ["Public gate", "Entrance gate"];

export function MovedTable({ entries, kind, empty, onRemove, onOverride, groups }: Props) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const needle = q.trim().toLowerCase();
  const rows = needle
    ? entries.filter((e) => [e.candidate.name, e.candidate.staffId, e.candidate.nationality, e.zone, e.role].some((v) => v.toLowerCase().includes(needle)))
    : entries;
  const allChecked = rows.length > 0 && rows.every((e) => selected.has(e.candidate.id));
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(rows.map((e) => e.candidate.id)));
  const isPlaced = kind === "placed";
  const COLS = isPlaced ? 9 : 8;
  const [tags, setTags] = useState<Record<string, string | null>>({});
  const tagOf = (id: string, i: number) => (id in tags ? tags[id] : DEFAULT_TAGS[i % 2]) ?? null;
  const [tagMenu, setTagMenu] = useState(false);
  const [tagDraft, setTagDraft] = useState<string | null>(null);
  const [bulkRemoving, setBulkRemoving] = useState(false);
  const sel = [...selected].filter((id) => entries.some((e) => e.candidate.id === id));
  const setTagFor = (ids: string[], v: string | null) => setTags((t) => { const n = { ...t }; ids.forEach((id) => (n[id] = v)); return n; });
  const bulkBtn = "rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <label className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or ID"
            aria-label="Search"
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
          />
        </label>
        <div className="flex items-center gap-2">
          {isPlaced && (
            <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary-subtle">
              <Download className="h-4 w-4" />
              Export All
            </button>
          )}
          <button type="button" className={cn("inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors", isPlaced ? "border-primary text-primary hover:bg-primary-subtle" : "border-border text-neutral-muted hover:bg-muted hover:text-foreground")}>
            <SlidersHorizontal className="h-4 w-4" />
            Filter
          </button>
        </div>
      </div>
      {isPlaced && sel.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={bulkBtn} onClick={() => setBulkRemoving(true)}>Unassign</button>
              <button type="button" className={bulkBtn}>Allocate</button>
              <button type="button" className={bulkBtn}>Export</button>
              <button type="button" className={bulkBtn}>Edit Role</button>
              <button type="button" className={cn(bulkBtn, "text-destructive")} onClick={() => setBulkRemoving(true)}>Remove</button>
              <div className="relative">
                <button type="button" aria-label="Tag actions" className={bulkBtn} onClick={() => setTagMenu((v) => !v)}>
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {tagMenu && (
                  <div className="absolute left-0 top-full z-20 mt-1 w-40 rounded-lg border border-border bg-popover p-1 text-sm shadow-md">
                    <button type="button" className="block w-full rounded-md px-3 py-2 text-left hover:bg-muted" onClick={() => { setTagMenu(false); setTagDraft(""); }}>Add/Edit tag</button>
                    <button type="button" className="block w-full rounded-md px-3 py-2 text-left text-destructive hover:bg-muted" onClick={() => { setTagMenu(false); setTagFor(sel, null); }}>Delete tag</button>
                  </div>
                )}
              </div>
            </div>
            <span className="text-sm text-neutral-muted">{sel.length} Selected</span>
          </div>
          {tagDraft !== null && (
            <form className="flex flex-wrap items-center gap-2" onSubmit={(ev) => { ev.preventDefault(); if (tagDraft.trim()) setTagFor(sel, tagDraft.trim()); setTagDraft(null); }}>
              <input autoFocus value={tagDraft} onChange={(ev) => setTagDraft(ev.target.value)} placeholder="Tag name, e.g. Public gate" className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none focus:border-primary" />
              <button type="submit" className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover">Save tag</button>
              <button type="button" className={bulkBtn} onClick={() => setTagDraft(null)}>Cancel</button>
            </form>
          )}
          {bulkRemoving && onRemove && (
            <ReasonPrompt
              placeholder={`Why are you removing ${sel.length} applicant(s)? (short reason)`}
              confirmLabel="Confirm remove"
              onConfirm={(r) => { setBulkRemoving(false); sel.forEach((id) => onRemove(id, r)); setSelected(new Set()); }}
              onCancel={() => setBulkRemoving(false)}
            />
          )}
        </div>
      )}
      <div className="overflow-x-auto rounded-card border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-neutral-muted">
            <tr>
              <th className="w-10 px-4 py-3">
                <input type="checkbox" aria-label="Select all" checked={allChecked} onChange={toggleAll} className="h-4 w-4 accent-primary" />
              </th>
              {["ID", "Staff/Applicant", "Nationality", "Zone", "Role", "Shift", LAST_COL[kind], ...(isPlaced ? ["Tages"] : [])].map((h) => (
                <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={COLS} className="h-48 text-center text-sm text-neutral-subtle">
                  {entries.length === 0 ? empty : "No matches"}
                </td>
              </tr>
            ) : (
              rows.map((e, i) => (
                <MovedRow key={e.candidate.id} cols={COLS} tag={isPlaced ? tagOf(e.candidate.id, i) : undefined} onEditTag={() => { setSelected(new Set([e.candidate.id])); setTagDraft(tagOf(e.candidate.id, i) ?? ""); }} e={e} kind={kind} onRemove={undefined} onOverride={e.source === "ai" ? onOverride : undefined} groups={groups} checked={selected.has(e.candidate.id)} onToggle={() => toggle(e.candidate.id)} />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MovedRow({ cols: COLS, tag, onEditTag, e, kind, onRemove, onOverride, groups, checked, onToggle }: { e: MovedEntry; kind: Props["kind"]; onRemove?: Props["onRemove"]; onOverride?: Props["onOverride"]; groups?: ZoneGroup[] | undefined; checked: boolean; onToggle: () => void; cols: number; tag?: string | null | undefined; onEditTag: () => void }) {
  const [removing, setRemoving] = useState(false);
  const [overriding, setOverriding] = useState(false);
  const zoneGroup = groups?.find((g) => g.zone === e.zone);
  const home = zoneGroup?.roles.find((r) => r.role === e.role);
  const checkedIn = false; // placed staff default to Not Checked-in until check-in exists
  return (
    <>
      <tr className={cn(checked && "bg-primary-subtle")}>
        <td className="px-4 py-3">
          <input type="checkbox" aria-label={`Select ${e.candidate.name}`} checked={checked} onChange={onToggle} className="h-4 w-4 accent-primary" />
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-neutral-muted">{e.candidate.staffId}</td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
              {initials(e.candidate.name)}
            </div>
            <span className="whitespace-nowrap font-medium">{e.candidate.name}</span>
          </div>
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-neutral-muted">{e.candidate.nationality}</td>
        <td className="whitespace-nowrap px-4 py-3 text-neutral-muted">{e.zone}</td>
        <td className="whitespace-nowrap px-4 py-3 text-neutral-muted">
          {e.role}
          {e.appliedRole && <div className="text-xs text-neutral-subtle">Applied as {e.appliedRole}</div>}
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-neutral-muted">{e.shift}</td>
        <td className="px-4 py-3">
          {kind === "placed" ? (
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm">
                <span className={cn("h-2 w-2 rounded-pill", checkedIn ? "bg-success" : "bg-neutral-subtle")} />
                <span className={checkedIn ? "text-success-hover" : "text-neutral-muted"}>{checkedIn ? "Checked-in" : "Not Checked-in"}</span>
              </span>
              {onRemove && !removing && (
                <button
                  type="button"
                  onClick={() => setRemoving(true)}
                  className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground"
                >
                  Remove
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-1">
              <span className="text-neutral-muted">{e.reason}</span>
              {kind === "rejected" && e.source && (
                <span className={cn("whitespace-nowrap rounded-pill border px-2 py-0.5 text-xs font-medium", e.source === "ai" ? "border-border bg-muted text-neutral-muted" : "border-primary-soft text-primary")}>
                  {SOURCE_LABEL[e.source]}
                </span>
              )}
              {onOverride && home && !overriding && (
                <button type="button" onClick={() => setOverriding(true)} className="mt-1 rounded-lg border border-border px-3 py-1 text-sm font-medium text-neutral-muted transition-colors hover:bg-muted hover:text-foreground">
                  Override
                </button>
              )}
            </div>
          )}
        </td>
        {kind === "placed" && (
          <td className="px-4 py-3">
            <button type="button" onClick={onEditTag} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill border border-foreground px-3 py-1 text-xs font-medium hover:bg-muted">
              {tag ?? "Add tag"}
              <Pencil className="h-3 w-3" />
            </button>
          </td>
        )}
      </tr>
      {overriding && onOverride && zoneGroup && home && (
        <tr>
          <td colSpan={COLS} className="px-4 pb-4">
            {/* Pinned to the visible width so the buttons stay on screen when the table scrolls sideways. */}
            {zoneGroup && home && (
              <OverridePanel
                className="sticky left-0 mt-0 w-[calc(100vw-6rem)] max-w-full md:w-auto"
                groups={groups ?? [zoneGroup]} c={e.candidate} zone={zoneGroup} home={home}
                onConfirm={(roleId) => { setOverriding(false); onOverride(e.candidate.id, roleId); }}
                onCancel={() => setOverriding(false)}
              />
            )}
          </td>
        </tr>
      )}
      {removing && (
        <tr>
          <td colSpan={COLS} className="px-4 pb-4">
            {/* Pinned to the visible width so the buttons stay on screen when the table scrolls sideways. */}
            <ReasonPrompt
              className="sticky left-4 max-w-[calc(100vw-4rem)] flex-wrap md:max-w-none"
              placeholder="Why are you removing them? (short reason)"
              confirmLabel="Confirm remove"
              onConfirm={(r) => {
                setRemoving(false);
                onRemove?.(e.candidate.id, r);
              }}
              onCancel={() => setRemoving(false)}
            />
          </td>
        </tr>
      )}
    </>
  );
}
