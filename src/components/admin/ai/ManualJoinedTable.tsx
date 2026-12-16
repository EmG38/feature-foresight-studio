import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Users } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { acceptedLabel } from "@/lib/crew-match/data";
import { useCrewMatch } from "@/lib/crew-match/context";
import { Button } from "@/components/ui/button";
import { ContractCell, ContractFilter } from "@/components/admin/plan/ContractStatus";
import { nextBackup } from "@/lib/crew-match/plan";
import { EmptyState, NoMatches } from "@/components/admin/EmptyState";
import { cn } from "@/lib/utils";
import { BulkToolbar, SelectAllCheckbox } from "./BulkToolbar";
import { initials, type JoinedEntry, type MovedEntry, type Role } from "@/lib/crew-match/data";
import { applicantMeta, type ContractStatus } from "@/lib/crew-match/score";

interface Props {
  joined: JoinedEntry[];
  placed: MovedEntry[];
  /** Show only these people (the over-capacity banner's "Show them"). */
  only?: Set<string> | undefined;
  /** Proposal 3, once a plan is published: show each contract's answer. */
  contracts?: boolean;
}

/** Manual Joined table: everyone accepted, with their zone or a "No zone" chip (RS 9.4). */
export function ManualJoinedTable({ joined, placed, only, contracts = false }: Props) {
  const navigate = useNavigate();
  const { groups, pending, assignZone, unassignZone, removeJoined, editRole, offerToBackup } =
    useCrewMatch();
  const [answer, setAnswer] = useState<ContractStatus | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const all = [
    ...joined.map((j) => ({
      c: j.candidate,
      role: j.role as string,
      zone: undefined as string | undefined,
      kept: !!j.keptWithoutZone,
      shift: j.shift,
      date: j.date,
      accepted: j.accepted,
      contract: j.contract,
    })),
    ...placed.map((p) => ({
      c: p.candidate,
      role: p.role,
      zone: p.zone,
      kept: false,
      shift: p.shift,
      date: p.date,
      accepted: p.accepted,
      contract: p.contract,
    })),
  ];
  const needle = q.trim().toLowerCase();
  const tally = { declined: 0, noReply: 0, sent: 0, accepted: 0 };
  for (const r of all) if (r.contract) tally[r.contract]++;
  const listed = all
    .filter((r) => (!only || only.has(r.c.id)) && (!contracts || !answer || r.contract === answer))
    // Declined contracts need the admin, so they come first.
    .sort((a, b) =>
      contracts ? Number(b.contract === "declined") - Number(a.contract === "declined") : 0,
    );
  const rows = needle
    ? listed.filter(({ c }) => c.name.toLowerCase().includes(needle) || c.staffId.includes(needle))
    : listed;
  const picked = rows.filter((r) => selected.has(r.c.id));
  const ids = picked.map((r) => r.c.id);
  const done = () => setSelected(new Set());
  if (all.length === 0)
    return (
      <EmptyState
        icon={Users}
        title="No one has joined yet"
        body="Accept applicants from Pending and they'll appear here, ready for a zone."
      />
    );
  const declined = all.filter((r) => r.contract === "declined");
  const offerable = declined.filter((r) => nextBackup(pending, r.role)).length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-10 w-72 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm">
          <Search className="h-4 w-4 text-neutral-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by Name/ID"
            className="flex-1 bg-transparent outline-none"
          />
        </label>
        {contracts && (
          <>
            <ContractFilter counts={tally} active={answer} onChange={setAnswer} />
            {offerable > 1 && (
              <Button
                variant="brand-outline"
                size="ds-md"
                type="button"
                className="ml-auto"
                onClick={() => {
                  offerToBackup(declined.map((r) => r.c.id));
                  setAnswer(null);
                }}
              >
                Offer declined places to backups
              </Button>
            )}
          </>
        )}
      </div>
      <BulkToolbar
        kind="joined"
        count={ids.length}
        groups={groups}
        roles={picked.map((r) => r.role as Role)}
        onAllocate={(gid) => {
          assignZone(ids, gid);
          done();
        }}
        onUnassign={
          picked.some((r) => r.zone)
            ? () => {
                unassignZone(ids);
                done();
              }
            : undefined
        }
        onEditRole={(change) => {
          editRole(ids, change);
          done();
        }}
        onRemove={(reason) => {
          removeJoined(ids, reason);
          done();
        }}
      />
      {rows.length === 0 ? (
        needle ? (
          <NoMatches query={q} onClear={() => setQ("")} />
        ) : (
          <EmptyState
            icon={Users}
            title="No contracts with this answer"
            body="Pick All to see everyone who joined."
          />
        )
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-background">
          <table className={cn("w-full text-sm", contracts ? "min-w-[1100px]" : "min-w-[800px]")}>
            <thead className="bg-muted text-xs text-neutral-muted">
              <tr className="text-left">
                <th className="w-12 px-4 py-3">
                  <SelectAllCheckbox
                    label="Select all"
                    selected={ids.length}
                    total={rows.length}
                    onChange={() =>
                      setSelected(
                        ids.length === rows.length ? new Set() : new Set(rows.map((r) => r.c.id)),
                      )
                    }
                  />
                </th>
                <th className="px-3 py-3 font-medium">ID</th>
                <th className="px-3 py-3 font-medium">Applicant</th>
                <th className="px-3 py-3 font-medium">Nationality</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium">Shift</th>
                <th className="px-3 py-3 font-medium">Zone</th>
                <th className="px-3 py-3 font-medium">Joined</th>
                {contracts && <th className="px-3 py-3 font-medium">Contract status</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ c, role, zone, kept, shift, date, accepted, contract }) => (
                <tr
                  key={c.id}
                  className={cn("hover:bg-muted/60", selected.has(c.id) && "bg-primary-subtle")}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${c.name}`}
                      checked={selected.has(c.id)}
                      onChange={() =>
                        setSelected((s) => {
                          const n = new Set(s);
                          if (n.has(c.id)) n.delete(c.id);
                          else n.add(c.id);
                          return n;
                        })
                      }
                      className="h-4 w-4 accent-primary"
                    />
                  </td>
                  <td className="px-3 py-3 text-neutral-muted">{c.staffId}</td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => navigate({ to: "/applicants/$id", params: { id: c.id } })}
                      className="flex items-center gap-2.5 font-medium hover:text-primary"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-primary-subtle text-xs font-semibold text-primary">
                        {initials(c.name)}
                      </span>
                      {c.name}
                    </button>
                  </td>
                  <td className="px-3 py-3">{c.nationality}</td>
                  <td className="px-3 py-3">{role}</td>
                  <td className="px-3 py-3">{shift ?? applicantMeta(c.id, c.score).shift}</td>
                  <td className="px-3 py-3">
                    {zone ? (
                      zone
                    ) : kept ? (
                      <span className="rounded-pill bg-muted px-2.5 py-0.5 text-xs font-medium text-neutral-muted">
                        Kept without zone
                      </span>
                    ) : (
                      <span className="rounded-pill bg-warning-100 px-2.5 py-0.5 text-xs font-medium text-warning-700">
                        No zone
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-neutral-muted">
                    <JoinedDate date={date} label={accepted ? acceptedLabel(accepted) : null} />
                  </td>
                  {contracts && (
                    <td className="px-3 py-3">
                      <ContractCell
                        status={contract}
                        backup={nextBackup(pending, role)?.name}
                        onOffer={() => offerToBackup([c.id])}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** The date, and on hover who accepted them and how. */
function JoinedDate({ date, label }: { date: Date; label: string | null }) {
  const text = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  if (!label) return <>{text}</>;
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="cursor-help underline decoration-neutral-300 decoration-dotted underline-offset-4"
          >
            {text}
          </button>
        </TooltipTrigger>
        <TooltipContent className="bg-neutral-950 px-3 py-2 text-white">{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
