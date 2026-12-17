import { useLayoutEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dsToast } from "@/components/ui/ds-toast";
import { PopupModal } from "@/components/ui/popup-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { applicants, crew } from "@/lib/crew-match/copy";
import { openSlots, type Candidate, type Role, type ZoneGroup } from "@/lib/crew-match/data";
import { EditRoleDialog, type RoleChange } from "./ApproveDialog";
import { RejectDialog } from "./RejectDialog";
import { MENU, MenuItem } from "./RowMenu";

interface PendingActions {
  kind: "pending";
  /** Opens the Accept pop-up. */
  onAccept: () => void;
  onReject: (reason: string) => void;
}

interface JoinedActions {
  kind: "joined";
  groups: ZoneGroup[];
  /** Roles of the selected people, for the Edit Role summary. */
  roles: Role[];
  onAssign: (groupId: string) => void;
  /** AI mode: puts the selected people in their suggested zones. */
  onConfirm?: (() => void) | undefined;
  /** undefined: nobody selected has a zone, so it's disabled. null: not offered in this view. */
  onUnassign?: (() => void) | undefined | null;
  onEditRole: (change: RoleChange) => void;
  onRemove: (reason: string) => void;
}

type Props = { count: number } & (PendingActions | JoinedActions);

/** Figma's bulk toolbar: a white card between the search row and the table while rows are selected. */
export function BulkToolbar(props: Props) {
  const { count } = props;
  const [popup, setPopup] = useState<"reject" | "assign" | "role" | null>(null);
  if (count === 0) return null;
  const close = () => setPopup(null);
  const people = props.kind === "pending" ? applicants : crew;
  return (
    <div
      role="toolbar"
      aria-label="Bulk actions"
      className="enter-rise sticky top-14 z-20 flex flex-wrap items-center gap-2 rounded-card border border-border bg-background px-6 py-3 shadow-sm"
    >
      {props.kind === "pending" ? (
        <>
          <Button variant="success-outline" size="ds-36" type="button" onClick={props.onAccept}>
            Accept
          </Button>
          <Button
            variant="danger-outline"
            size="ds-36"
            type="button"
            onClick={() => setPopup("reject")}
          >
            Reject
          </Button>
        </>
      ) : (
        <>
          {props.onConfirm && (
            <Button variant="success-outline" size="ds-36" type="button" onClick={props.onConfirm}>
              Confirm
            </Button>
          )}
          <Button
            variant="neutral"
            size="ds-36"
            type="button"
            disabled={props.groups.length === 0}
            onClick={() => setPopup("assign")}
          >
            Assign
          </Button>
          {props.onUnassign !== null && (
            <Button
              variant="neutral"
              size="ds-36"
              type="button"
              disabled={!props.onUnassign}
              onClick={props.onUnassign}
            >
              Unassign
            </Button>
          )}
          <Button
            variant="neutral"
            size="ds-36"
            type="button"
            onClick={() => dsToast("success", `${people(count)} exported`)}
          >
            Export
          </Button>
          <Button variant="neutral" size="ds-36" type="button" onClick={() => setPopup("role")}>
            Edit role
          </Button>
          <Button
            variant="danger-outline"
            size="ds-36"
            type="button"
            onClick={() => setPopup("reject")}
          >
            Remove
          </Button>
        </>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="neutral" size="ds-36" type="button" aria-label="Tag actions">
            <Pencil className="!size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className={MENU}>
          <MenuItem onSelect={() => dsToast("success", `Tag updated for ${people(count)}`)}>
            Add or edit tag
          </MenuItem>
          <MenuItem danger onSelect={() => dsToast("success", `Tag deleted from ${people(count)}`)}>
            Delete tag
          </MenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="ml-auto text-sm text-neutral-muted">{count} selected</span>

      <RejectDialog
        open={popup === "reject"}
        count={count}
        action={props.kind === "pending" ? "reject" : "remove"}
        crewList={props.kind === "joined"}
        onClose={close}
        onReject={props.kind === "pending" ? props.onReject : props.onRemove}
      />
      {props.kind === "joined" && (
        <>
          <AssignDialog
            open={popup === "assign"}
            roles={props.roles}
            groups={props.groups}
            onCancel={close}
            onConfirm={(id) => {
              close();
              props.onAssign(id);
            }}
          />
          <EditRoleDialog
            open={popup === "role"}
            count={count}
            roles={props.roles}
            onClose={close}
            onSave={(change) => {
              close();
              props.onEditRole(change);
            }}
          />
        </>
      )}
    </div>
  );
}

/** Select-all checkbox: shows the minus when only some rows are selected. */
export function SelectAllCheckbox({
  label,
  selected,
  total,
  onChange,
}: {
  label: string;
  selected: number;
  total: number;
  onChange: () => void;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      ref={(el) => {
        if (el) el.indeterminate = selected > 0 && selected < total;
      }}
      checked={total > 0 && selected === total}
      disabled={total === 0}
      onChange={onChange}
      className="h-4 w-4 accent-primary"
    />
  );
}

/** Selects everyone in one role section. */
export function SelectRows({
  label,
  people,
  selected,
  onSelected,
}: {
  label: string;
  people: Candidate[];
  selected: Set<string>;
  onSelected: (next: Set<string>) => void;
}) {
  if (people.length === 0) return null;
  const on = people.filter((c) => selected.has(c.id)).length;
  return (
    <SelectAllCheckbox
      label={label}
      selected={on}
      total={people.length}
      onChange={() => {
        const n = new Set(selected);
        for (const c of people) {
          if (on < people.length) n.add(c.id);
          else n.delete(c.id);
        }
        onSelected(n);
      }}
    />
  );
}

/** Pick one zone for people who already joined. A full zone can still be picked; it says so. */
export function AssignDialog({
  open,
  roles,
  groups,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  /** The role of each person. */
  roles: Role[];
  groups: ZoneGroup[];
  onCancel: () => void;
  onConfirm: (groupId: string) => void;
}) {
  const [pick, setPick] = useState("");
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef(roles);
  if (open) last.current = roles;
  const shown = last.current;
  useLayoutEffect(() => {
    if (open) setPick("");
  }, [open]);
  const need = [...new Set(shown)].map((role) => ({
    role,
    n: shown.filter((r) => r === role).length,
  }));
  const options = groups.map((g) => {
    const wanted = need.flatMap(({ role, n }) => {
      const r = g.roles.find((x) => x.role === role);
      return r ? [{ role, n, open: openSlots(r) }] : [];
    });
    return {
      id: g.id,
      label: `${g.zone} · ${g.area}`,
      sub:
        wanted.length === 0
          ? `Doesn't need ${need.length === 1 ? need[0]!.role : "these roles"}`
          : wanted
              .map(({ role, n, open }) =>
                open >= n
                  ? `${role} · ${open} open`
                  : `${role} · ${open === 0 ? "full" : `${open} open`}, ${n - open} over`,
              )
              .join(", "),
      full: wanted.some((w) => w.open < w.n),
      disabled: wanted.length === 0,
    };
  });
  const all = options.filter((o) => !o.disabled);
  return (
    <PopupModal
      open={open}
      onClose={onCancel}
      title={`Assign ${crew(shown.length)} to a zone`}
      description={
        need.length > 1
          ? "Anyone whose role the zone doesn't need is skipped."
          : all.length > 0 && all.every((o) => o.full)
            ? "Every zone is full for this role. You can still pick one and go over."
            : undefined
      }
      confirmLabel="Assign"
      confirmDisabled={!pick}
      onConfirm={() => onConfirm(pick)}
    >
      <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
        {options.map((o) => (
          <label
            key={o.id}
            className={cn(
              "flex items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm",
              o.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
              pick === o.id ? "border-primary bg-primary-subtle/60" : "border-border",
            )}
          >
            <input
              type="radio"
              name="assign-zone"
              checked={pick === o.id}
              disabled={o.disabled}
              onChange={() => setPick(o.id)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span>
              <span className="block font-medium">{o.label}</span>
              <span className={cn("text-xs", o.full ? "text-warning-700" : "text-neutral-muted")}>
                {o.sub}
              </span>
            </span>
          </label>
        ))}
      </div>
    </PopupModal>
  );
}
