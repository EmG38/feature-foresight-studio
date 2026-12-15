import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dsToast } from "@/components/ui/ds-toast";
import { PopupModal } from "@/components/ui/popup-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Role, ZoneGroup } from "@/lib/crew-match/data";
import { EditRoleDialog, type RoleChange } from "./ApproveDialog";
import { RejectDialog } from "./RejectDialog";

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

const SMALL = "rounded-md";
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
          <Button
            variant="success-outline"
            size="ds-sm"
            type="button"
            className={SMALL}
            onClick={props.onApprove}
          >
            Approve
          </Button>
          <Button
            variant="danger-outline"
            size="ds-sm"
            type="button"
            className={SMALL}
            onClick={() => setPopup("reject")}
          >
            Reject
          </Button>
        </>
      ) : (
        <>
          <Button
            variant="neutral"
            size="ds-sm"
            type="button"
            className={SMALL}
            disabled={!props.onUnassign}
            onClick={props.onUnassign}
          >
            Unassign
          </Button>
          <Button
            variant="neutral"
            size="ds-sm"
            type="button"
            className={SMALL}
            disabled={props.groups.length === 0}
            onClick={() => setPopup("allocate")}
          >
            Allocate
          </Button>
          <Button
            variant="neutral"
            size="ds-sm"
            type="button"
            className={SMALL}
            onClick={() => dsToast("success", `${people(count)} exported.`)}
          >
            Export
          </Button>
          <Button
            variant="neutral"
            size="ds-sm"
            type="button"
            className={SMALL}
            onClick={() => setPopup("role")}
          >
            Edit Role
          </Button>
          <Button
            variant="danger-outline"
            size="ds-sm"
            type="button"
            className={SMALL}
            onClick={() => setPopup("reject")}
          >
            Remove
          </Button>
        </>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="neutral"
            size="ds-sm"
            type="button"
            aria-label="Tag actions"
            className={SMALL}
          >
            <Pencil className="!size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-40">
          <DropdownMenuItem
            onSelect={() => dsToast("success", `Tag updated for ${people(count)}.`)}
          >
            Add/Edit Tag
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-error-500 focus:text-error-500"
            onSelect={() => dsToast("success", `Tag deleted from ${people(count)}.`)}
          >
            Delete Tag
          </DropdownMenuItem>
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
            count={count}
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

function AllocateDialog({
  open,
  count,
  groups,
  withSuggested,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  count: number;
  groups: ZoneGroup[];
  withSuggested: boolean;
  onCancel: () => void;
  onConfirm: (groupId: string) => void;
}) {
  const [pick, setPick] = useState(withSuggested ? SUGGESTED : "");
  const options = [
    ...(withSuggested
      ? [{ id: SUGGESTED, label: "AI suggested zone", sub: "Each applicant's suggested zone" }]
      : []),
    ...groups.map((g) => ({
      id: g.id,
      label: `${g.zone} · ${g.area}`,
      sub: g.roles.map((r) => r.role).join(", "),
    })),
  ];
  return (
    <PopupModal
      open={open}
      onClose={onCancel}
      title="Allocate to a zone"
      lead={<p className="text-center">You are about to allocate {people(count)}.</p>}
      description="Applicants whose role the zone doesn't need are skipped."
      confirmLabel="Allocate"
      confirmDisabled={!pick}
      onConfirm={() => onConfirm(pick)}
    >
      <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
        {options.map((o) => (
          <label
            key={o.id}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm",
              pick === o.id ? "border-primary bg-primary-subtle/60" : "border-border",
            )}
          >
            <input
              type="radio"
              name="allocate-zone"
              checked={pick === o.id}
              onChange={() => setPick(o.id)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span>
              <span className="block font-medium">{o.label}</span>
              <span className="text-xs text-neutral-muted">{o.sub}</span>
            </span>
          </label>
        ))}
      </div>
    </PopupModal>
  );
}
