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
import { openSlots, type Role, type ZoneGroup } from "@/lib/crew-match/data";
import { EditRoleDialog, type RoleChange } from "./ApproveDialog";
import { RejectDialog } from "./RejectDialog";
import { MENU, MenuItem } from "./RowMenu";

interface PendingActions {
  kind: "pending";
  /** Opens the Approve pop-up. */
  onApprove: () => void;
  onReject: (reason: string) => void;
}

interface JoinedActions {
  kind: "joined";
  groups: ZoneGroup[];
  /** Roles of the selected people, for the Edit Role summary. */
  roles: Role[];
  onAllocate: (groupId: string) => void;
  /** AI mode: adds "AI suggested zone" as the first choice in Allocate. */
  onAllocateSuggested?: () => void;
  /** Left out when nobody selected has a zone: the button shows as disabled. */
  onUnassign?: (() => void) | undefined;
  onEditRole: (change: RoleChange) => void;
  onRemove: (reason: string) => void;
}

type Props = { count: number } & (PendingActions | JoinedActions);

const people = (n: number) => `${n} applicant${n === 1 ? "" : "s"}`;

/** Figma's bulk toolbar: a white card between the search row and the table while rows are selected. */
export function BulkToolbar(props: Props) {
  const { count } = props;
  const [popup, setPopup] = useState<"reject" | "allocate" | "role" | null>(null);
  if (count === 0) return null;
  const close = () => setPopup(null);
  return (
    <div
      role="toolbar"
      aria-label="Bulk actions"
      className="enter-rise sticky top-14 z-20 flex flex-wrap items-center gap-2 rounded-card border border-border bg-background px-6 py-3 shadow-sm"
    >
      {props.kind === "pending" ? (
        <>
          <Button variant="success-outline" size="ds-36" type="button" onClick={props.onApprove}>
            Approve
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
          <Button
            variant="neutral"
            size="ds-36"
            type="button"
            disabled={!props.onUnassign}
            onClick={props.onUnassign}
          >
            Unassign
          </Button>
          <Button
            variant="neutral"
            size="ds-36"
            type="button"
            disabled={props.groups.length === 0}
            onClick={() => setPopup("allocate")}
          >
            Allocate
          </Button>
          <Button
            variant="neutral"
            size="ds-36"
            type="button"
            onClick={() => dsToast("success", `${people(count)} exported.`)}
          >
            Export
          </Button>
          <Button variant="neutral" size="ds-36" type="button" onClick={() => setPopup("role")}>
            Edit Role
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
          <MenuItem onSelect={() => dsToast("success", `Tag updated for ${people(count)}.`)}>
            Add/Edit Tag
          </MenuItem>
          <MenuItem
            danger
            onSelect={() => dsToast("success", `Tag deleted from ${people(count)}.`)}
          >
            Delete Tag
          </MenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="ml-auto text-sm text-neutral-muted">{count} Selected</span>

      <RejectDialog
        open={popup === "reject"}
        count={count}
        action={props.kind === "pending" ? "reject" : "remove"}
        onClose={close}
        onReject={props.kind === "pending" ? props.onReject : props.onRemove}
      />
      {props.kind === "joined" && (
        <>
          <AllocateDialog
            open={popup === "allocate"}
            roles={props.roles}
            groups={props.groups}
            withSuggested={!!props.onAllocateSuggested}
            onCancel={close}
            onConfirm={(id) => {
              close();
              if (id === SUGGESTED) props.onAllocateSuggested?.();
              else props.onAllocate(id);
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

/** Table header checkbox: shows the minus when only some rows are selected. */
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

const SUGGESTED = "__ai";

/** Pick one zone for people who already joined. A full zone can still be picked; it says so. */
export function AllocateDialog({
  open,
  roles,
  groups,
  withSuggested = false,
  verb = "Allocate",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  /** The role of each person. */
  roles: Role[];
  groups: ZoneGroup[];
  withSuggested?: boolean;
  verb?: "Allocate" | "Assign";
  onCancel: () => void;
  onConfirm: (groupId: string) => void;
}) {
  const start = withSuggested ? SUGGESTED : "";
  const [pick, setPick] = useState(start);
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef(roles);
  if (open) last.current = roles;
  const shown = last.current;
  useLayoutEffect(() => {
    if (open) setPick(start);
  }, [open, start]);
  const need = [...new Set(shown)].map((role) => ({
    role,
    n: shown.filter((r) => r === role).length,
  }));
  const options = [
    ...(withSuggested
      ? [
          {
            id: SUGGESTED,
            label: "AI suggested zone",
            sub: "Each applicant's suggested zone",
            full: false,
            disabled: false,
          },
        ]
      : []),
    ...groups.map((g) => {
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
                    : `${role} · ${open === 0 ? "full" : `${open} open`}, goes ${n - open} over`,
                )
                .join(", "),
        full: wanted.some((w) => w.open < w.n),
        disabled: wanted.length === 0,
      };
    }),
  ];
  const all = options.filter((o) => o.id !== SUGGESTED && !o.disabled);
  return (
    <PopupModal
      open={open}
      onClose={onCancel}
      title={`${verb} to a zone`}
      lead={
        <p className="text-center">
          You are about to {verb.toLowerCase()} {people(shown.length)}.
        </p>
      }
      description={
        need.length > 1
          ? "Applicants whose role the zone doesn't need are skipped."
          : all.length > 0 && all.every((o) => o.full)
            ? "Every zone is full for this role. You can still pick one, and it will go over its number."
            : "Pick the zone they will work in."
      }
      confirmLabel={verb}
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
              name="allocate-zone"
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
