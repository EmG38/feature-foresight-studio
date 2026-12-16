import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, CircleCheck, MapPinOff, UserSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TierChip } from "@/components/admin/TierChip";
import { isLowScore } from "@/lib/crew-match/data";
import type { ReviewItem } from "@/lib/crew-match/plan";

export interface ReviewActions {
  open: (cellKey: string) => void;
  keep: (keys: string[]) => void;
  replace: (item: Extract<ReviewItem, { kind: "person" }>) => void;
  reject: (ids: string[]) => void;
  fillRole: (item: Extract<ReviewItem, { kind: "short" }>) => void;
  acceptWithoutZone: (ids: string[]) => void;
}

interface Props {
  items: ReviewItem[];
  /** Decided already: what publishing will also do. */
  rejecting: number;
  withoutZone: number;
  onClearRejected: () => void;
  onClearWithoutZone: () => void;
  act: ReviewActions;
}

const people = (n: number) => `${n} ${n === 1 ? "applicant" : "applicants"}`;

/** Only the exceptions: everything else in the plan is fine as it is. */
export function ReviewCard({
  items,
  rejecting,
  withoutZone,
  onClearRejected,
  onClearWithoutZone,
  act,
}: Props) {
  const flagged = items.filter((i) => i.kind === "person");
  return (
    <section
      aria-label="Needs your review"
      className="flex max-h-[560px] flex-col overflow-hidden rounded-card border border-border bg-background"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <h2 className="text-base font-semibold">Needs your review</h2>
        {items.length > 0 && (
          <span className="rounded-pill bg-error-500 px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
            {items.length}
          </span>
        )}
        {flagged.length > 1 && (
          <button
            type="button"
            onClick={() => act.keep(flagged.map((i) => i.key))}
            className="ml-auto text-[13px] font-medium text-primary hover:underline"
          >
            Keep all {flagged.length} people
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-9 text-center">
          <CircleCheck className="h-8 w-8 text-success" />
          <p className="font-medium">Nothing needs your review</p>
        </div>
      ) : (
        <ul className="min-h-0 divide-y divide-border overflow-y-auto">
          {items.map((item) => (
            <Item key={item.key} item={item} act={act} />
          ))}
        </ul>
      )}
      {(rejecting > 0 || withoutZone > 0) && (
        <div className="flex flex-col gap-1 border-t border-border bg-muted px-4 py-2.5 text-[13px] text-neutral-muted">
          {withoutZone > 0 && (
            <Staged onClear={onClearWithoutZone}>
              {people(withoutZone)} will be accepted without a zone
            </Staged>
          )}
          {rejecting > 0 && (
            <Staged onClear={onClearRejected}>{people(rejecting)} will be rejected</Staged>
          )}
        </div>
      )}
    </section>
  );
}

function Staged({ children, onClear }: { children: ReactNode; onClear: () => void }) {
  return (
    <p className="flex items-center justify-between gap-3">
      <span>{children}</span>
      <button type="button" onClick={onClear} className="font-medium text-primary hover:underline">
        Undo
      </button>
    </p>
  );
}

function Item({ item, act }: { item: ReviewItem; act: ReviewActions }) {
  if (item.kind === "person") {
    const { c, score } = { c: item.person.c, score: item.better?.c.score };
    const { cell } = item;
    return (
      <Row
        icon={<AlertTriangle className={isLowScore(c) ? "text-error-500" : "text-warning-500"} />}
        title={c.name}
        chip={<TierChip c={{ ...c, headsUp: "" }} />}
        body={
          <>
            {c.headsUp ?? "The score is below 40%"}
            <button
              type="button"
              onClick={() => act.open(cell.key)}
              className="mt-0.5 block text-primary hover:underline"
            >
              {cell.group.zone} · {cell.role}
            </button>
          </>
        }
      >
        {item.better ? (
          <Fix variant="brand-outline" onClick={() => act.replace(item)}>
            Replace with backup ({score})
          </Fix>
        ) : (
          <Fix variant="danger-outline" onClick={() => act.reject([c.id])}>
            Reject
          </Fix>
        )}
        <Fix onClick={() => act.keep([c.id])}>Keep</Fix>
      </Row>
    );
  }
  if (item.kind === "short")
    return (
      <Row
        icon={<UserSearch className="text-error-500" />}
        title={`${item.role} is ${item.gap} short`}
        body={`${item.zones.join(", ")}. ${item.canFill ? "Backups can fill this." : "No applicants left for this role."}`}
      >
        {item.canFill && (
          <Fix variant="brand-outline" onClick={() => act.fillRole(item)}>
            Fill with backups
          </Fix>
        )}
        <Fix onClick={() => act.keep([item.key])}>Leave open</Fix>
      </Row>
    );
  if (item.kind === "over")
    return (
      <Row
        icon={<MapPinOff className="text-warning-500" />}
        title={`${item.people.length} joined with no zone place`}
        body="More people joined than the zones need."
      >
        <Fix variant="brand-outline" onClick={() => act.keep([item.key])}>
          Keep without zone
        </Fix>
        <CreateZone />
      </Row>
    );
  const low = item.people.filter((p) => isLowScore(p.c)).map((p) => p.c.id);
  return (
    <Row
      icon={<MapPinOff className="text-warning-500" />}
      title={`${people(item.people.length)} with no zone place`}
      body="Every place for their role is filled. They stay in Pending as backups unless you decide now."
    >
      <Fix variant="brand-outline" onClick={() => act.keep([item.key])}>
        Keep as backups
      </Fix>
      <Fix onClick={() => act.acceptWithoutZone(item.people.map((p) => p.c.id))}>
        Accept without zone
      </Fix>
      {low.length > 0 && (
        <Fix variant="danger-outline" onClick={() => act.reject(low)}>
          Reject all below 40% ({low.length})
        </Fix>
      )}
      <CreateZone />
    </Row>
  );
}

function Row({
  icon,
  title,
  chip,
  body,
  children,
}: {
  icon: ReactNode;
  title: string;
  chip?: ReactNode;
  body: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-2.5 px-4 py-3.5 text-sm">
      <span className="mt-0.5 shrink-0 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="font-medium">{title}</p>
          {chip}
        </div>
        <div className="mt-0.5 text-[13px] leading-5 text-neutral-muted">{body}</div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">{children}</div>
      </div>
    </li>
  );
}

function Fix({
  variant = "neutral",
  onClick,
  children,
}: {
  variant?: "neutral" | "brand-outline" | "danger-outline";
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button variant={variant} size="ds-sm" type="button" onClick={onClick}>
      {children}
    </Button>
  );
}

const CreateZone = () => (
  <Link to="/zones" className="px-2 py-1.5 text-[13px] font-medium text-primary hover:underline">
    Create zone
  </Link>
);
