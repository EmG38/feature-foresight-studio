import { useLayoutEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionButton, WhyOff } from "@/components/ui/why-off";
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
import { MENU } from "./RowMenu";
import { OptionRadio } from "@/components/ui/option-radio";
import { useNavigate } from "@tanstack/react-router";
import { useTagPopup } from "./useTagPopup";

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
  /** AI mode only: the Assign pop-up offers "Suggested zones" for the selected people. */
  suggested?: SuggestedZones | undefined;
  /** Left out when nobody selected has a zone: the button is off. */
  onUnassign?: (() => void) | undefined;
  onEditRole: (change: RoleChange) => void;
  onRemove: (reason: string) => void;
}

type Props = {
  /** The selected people. */
  ids: string[];
} & (PendingActions | JoinedActions);

/**
 * Figma's bulk toolbar: a white card between the search row and the table. With nobody
 * selected its buttons are off, never hidden.
 */
export function BulkToolbar(props: Props) {
  const { ids } = props;
  const count = ids.length;
  const tagging = useTagPopup();
  const [popup, setPopup] = useState<"reject" | "assign" | "role" | null>(null);
  const close = () => setPopup(null);
  const people = props.kind === "pending" ? applicants : crew;
  const off =
    count === 0 ? `Select ${props.kind === "pending" ? "applicants" : "crew"} first` : undefined;
  return (
    <div
      role="toolbar"
      aria-label="Bulk actions"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-card border border-border bg-background px-6 py-3",
        !off && "sticky top-14 z-20 shadow-sm",
      )}
    >
      {props.kind === "pending" ? (
        <>
          <ActionButton variant="success-outline" off={off} onClick={props.onAccept}>
            Accept
          </ActionButton>
          <ActionButton variant="danger-outline" off={off} onClick={() => setPopup("reject")}>
            Reject
          </ActionButton>
        </>
      ) : (
        <>
          <ActionButton variant="neutral" off={off} onClick={() => setPopup("assign")}>
            Assign
          </ActionButton>
          <ActionButton
            variant="neutral"
            off={off ?? (props.onUnassign ? undefined : "No one selected has a zone")}
            onClick={props.onUnassign ?? undefined}
          >
            Unassign
          </ActionButton>
          <ActionButton
            variant="neutral"
            off={off}
            onClick={() => dsToast("success", `${people(count)} exported`)}
          >
            Export
          </ActionButton>
          <ActionButton variant="neutral" off={off} onClick={() => setPopup("role")}>
            Edit role
          </ActionButton>
          <ActionButton variant="danger-outline" off={off} onClick={() => setPopup("reject")}>
            Remove
          </ActionButton>
        </>
      )}
      <DropdownMenu>
        <WhyOff reason={off}>
          <DropdownMenuTrigger asChild disabled={!!off}>
            <Button variant="neutral" size="ds-36" type="button" aria-label="Tag actions">
              <Pencil className="!size-3.5" />
            </Button>
          </DropdownMenuTrigger>
        </WhyOff>
        <DropdownMenuContent align="start" className={MENU}>
          {tagging.items(ids)}
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="ml-auto text-sm text-neutral-muted">{count} selected</span>
      {tagging.popup}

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
            suggested={
              props.suggested && {
                ...props.suggested,
                // Assigning to the suggested zones closes the pop-up too.
                onAssign: () => {
                  close();
                  props.suggested?.onAssign();
                },
              }
            }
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
      title={total === 0 ? "No one to select" : undefined}
      onChange={onChange}
      className="h-4 w-4 accent-primary disabled:cursor-not-allowed"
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

/** AI mode: how many of the selected people have a zone suggested, and how to give them theirs. */
export interface SuggestedZones {
  n: number;
  onAssign: () => void;
}
const SUGGESTED = "suggested";

/**
 * Pick one zone for people who already joined. A full zone can still be picked; it says so.
 * A zone whose supervisor place is taken can't take another supervisor.
 */
export function AssignDialog({
  open,
  roles,
  groups,
  suggested,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  /** The role of each person. */
  roles: Role[];
  groups: ZoneGroup[];
  /** AI mode: offers each person their suggested zone, first. */
  suggested?: SuggestedZones | undefined;
  onCancel: () => void;
  onConfirm: (groupId: string) => void;
}) {
  const [pick, setPick] = useState("");
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef(roles);
  if (open) last.current = roles;
  const shown = last.current;
  useLayoutEffect(() => {
    if (open) setPick(suggested && suggested.n > 0 ? SUGGESTED : "");
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    const supervisor = wanted.find((w) => w.role === "Supervisor");
    const noSupervisor = !!supervisor && supervisor.open < supervisor.n;
    return {
      id: g.id,
      label: `${g.zone} · ${g.area}`,
      sub: noSupervisor
        ? "This zone already has a supervisor"
        : wanted.length === 0
          ? `Doesn't need ${need.length === 1 ? need[0]!.role : "these roles"}`
          : wanted
              .map(({ role, n, open }) =>
                open >= n
                  ? `${role} · ${open} open`
                  : `${role} · ${open === 0 ? "full" : `${open} open`}, ${n - open} over`,
              )
              .join(", "),
      full: wanted.some((w) => w.open < w.n),
      disabled: wanted.length === 0 || noSupervisor,
    };
  });
  const all = options.filter((o) => !o.disabled);
  const navigate = useNavigate();
  const roleNames = need.length === 1 ? need[0]!.role : "these roles";
  // Nothing to pick: say why, and offer to make a zone instead.
  const empty =
    groups.length === 0
      ? "No zones created yet. Add the first zone to assign crew to it."
      : all.length === 0 && !(suggested && suggested.n > 0)
        ? options.some((o) => o.sub === "This zone already has a supervisor")
          ? "Every zone already has a supervisor."
          : `No zone needs ${roleNames} yet.`
        : undefined;
  return (
    <PopupModal
      open={open}
      onClose={onCancel}
      title={`Assign ${crew(shown.length)} to a zone`}
      description={
        empty ??
        (need.length > 1
          ? "Pick a zone. Anyone whose role it doesn't need is skipped."
          : all.length > 0 && all.every((o) => o.full)
            ? "Every zone is full for this role. You can still pick one and go over."
            : `Pick a zone for ${shown.length === 1 ? "this crew member" : "them"}.`)
      }
      confirmLabel={empty ? "Add New Zone" : "Assign"}
      confirmOff={empty || pick ? undefined : "Pick a zone first"}
      onConfirm={() => {
        if (empty) {
          onCancel();
          void navigate({ to: "/zones", search: { add: "zone" } });
        } else if (pick === SUGGESTED) suggested?.onAssign();
        else onConfirm(pick);
      }}
    >
      {!empty && (
        <div
          className="flex max-h-72 flex-col gap-3 overflow-y-auto"
          role="radiogroup"
          aria-label="Zone"
        >
          {[
            ...(suggested
              ? [
                  {
                    id: SUGGESTED,
                    label: "Suggested zones",
                    sub:
                      suggested.n === 0
                        ? "No one selected has a suggested zone"
                        : suggested.n === shown.length
                          ? "Each to the zone AI suggested"
                          : `${suggested.n} of ${shown.length} have a suggested zone. Only they are assigned.`,
                    full: false,
                    disabled: suggested.n === 0,
                  },
                ]
              : []),
            ...options,
          ].map((o) => (
            <OptionRadio
              key={o.id}
              name="assign-zone"
              checked={pick === o.id}
              disabled={!!o.disabled}
              onChange={() => setPick(o.id)}
              label={o.label}
              help={o.sub}
            />
          ))}
        </div>
      )}
    </PopupModal>
  );
}
