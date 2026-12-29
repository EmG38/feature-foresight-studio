import { Button } from "@/components/ui/button";
import { NewShareLine } from "@/components/admin/ai/NewShare";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { Download, X } from "lucide-react";
import { ActionButton } from "@/components/ui/why-off";
import { dsToast } from "@/components/ui/ds-toast";
import { ExportAll } from "@/components/admin/ExportAll";
import { isCheckedIn } from "@/lib/prototype/table-style";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScoringRulesDialog } from "@/components/admin/ScoringRulesDialog";
import { AdminShell } from "@/components/admin/AdminShell";
import { cn } from "@/lib/utils";
import { NoZoneChip } from "@/components/admin/NoZoneChip";
import { useCrewMatch } from "@/lib/crew-match/context";
import { MovedTable } from "@/components/admin/MovedTable";
import { EventHeader } from "@/components/event/EventHeader";
import { isZoneFull, waitingForZone, zoneFilled, zoneQuota } from "@/lib/crew-match/data";
import {
  BLANK_SCENARIOS,
  NO_RESULTS_QUERY,
  SCENARIOS,
  scenarioData,
  type ScenarioDataId,
  type ScenarioId,
  type ScenarioView,
} from "@/lib/crew-match/scenarios";
import { ZONES } from "@/lib/crew-match/zones";
import { AiTriggerButton } from "@/components/admin/ai/AiTriggerButton";
import { AiModeFrame } from "@/components/admin/ai/AiModeFrame";
import type { Reshuffler } from "@/components/admin/ai/reshuffle";
import { ManualPendingTable } from "@/components/admin/ai/ManualPendingTable";
import { AiPendingByRole } from "@/components/admin/ai/AiPendingByRole";
import { AiZoneSuggestions } from "@/components/admin/ai/AiZoneSuggestions";
import { ManualJoinedTable } from "@/components/admin/ai/ManualJoinedTable";
import { SuggestSetupDialog, type SuggestMode } from "@/components/admin/ai/SuggestSetupDialog";
import { AiIntro } from "@/components/admin/ai/AiIntro";
import { forgetIntros, introHidden, setIntroHidden, type IntroKind } from "@/lib/prototype/intro";
import { SplitDialog } from "@/components/admin/ai/SplitDialog";
import { hasPlacesToFill, rebalanceMoves, type SplitMode } from "@/lib/crew-match/rebalance";
import { OneZoneBanner } from "@/components/admin/ai/OneZoneBanner";
import { useAiView } from "@/components/admin/ai/useAiView";
import { PrototypeBar } from "@/components/admin/ai/PrototypeBar";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Applicants · Proline" },
      {
        name: "description",
        content: "Review applicants and accept crew for your event.",
      },
      { property: "og:title", content: "Applicants · Proline" },
      {
        property: "og:description",
        content: "Review applicants and accept crew for your event.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: zodValidator(
    z.object({
      zone: z.string().optional().catch(undefined),
      /** Which design proposal to show: 1 (default) or 2. Anything else falls back to 1. */
      p: z.coerce.number().int().min(1).max(2).optional().catch(undefined),
    }),
  ),
  component: CrewMatchPage,
});

const TABS = ["Pending", "Joined", "Rejected", "Removed"] as const;
type Tab = (typeof TABS)[number];
const viewOf = (ai: NonNullable<AiState>): ScenarioView =>
  ai.tab === "Joined" ? "joined" : ai.mode;
type AiState = null | { tab: "Pending"; mode: SuggestMode } | { tab: "Joined"; split?: SplitMode };

function CrewMatchPage() {
  const { zone, p } = Route.useSearch();
  const proposal: 1 | 2 = p === 2 ? 2 : 1;
  const navigate = useNavigate({ from: "/" });
  const [tab, setTabRaw] = useState<Tab>(zone ? "Joined" : "Pending");
  const [rulesOpen, setRulesOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [splitOpen, setSplitOpen] = useState(false);
  // Joined: the "N without a zone" chip shows only them.
  const [noZoneOnly, setNoZoneOnly] = useState(false);
  // The 3-step intro: shown the first time each AI starts, and again from "How it works".
  // auto: opened by itself when an AI starts, not from "How it works" or "Show walkthrough".
  const [intro, setIntro] = useState<{ kind: IntroKind; go: () => void; auto?: boolean } | null>(
    null,
  );
  const withIntro = (kind: IntroKind, go: () => void) => {
    if (introHidden(kind)) go();
    else setIntro({ kind, go, auto: true });
  };
  const [ai, setAiRaw] = useState<AiState>(zone ? { tab: "Joined" } : null);
  const [aiRun, setAiRun] = useState(0);
  const setAi = (next: AiState) => {
    setAiRaw(next);
    setAiRun((n) => n + 1);
  };
  const {
    groups,
    pending,
    joined,
    placed,
    rejected,
    removed,
    placeInZones,
    scenario,
    setScenario,
    data,
    resetDemo,
  } = useCrewMatch();
  const [view, setView] = useAiView();
  const suggestions = useRef<Reshuffler>(null);
  const reshuffle = () => suggestions.current?.reshuffle();
  const switchProposal = (next: 1 | 2) => {
    exitAi();
    navigate({ search: (s) => ({ ...s, p: next === 1 ? undefined : next }) });
  };
  const onlyZone = groups.length === 1 ? groups[0] : undefined;
  // Every scenario pick is a fresh event: start its tables with nothing selected.
  const [eventRun, setEventRun] = useState(0);
  const initialQuery = scenario === "noResults" ? NO_RESULTS_QUERY : "";
  // Normal has two starts: Pending's keeps open places for applicants, Joined's has crew waiting
  // for them. The view switches between them while nothing was changed yet.
  const loaded = data;
  const start = useMemo(() => scenarioData(loaded), [loaded]);
  const untouched =
    scenario === "normal" &&
    joined.length === start.joined.length &&
    placed.length === start.placed.length &&
    pending.reduce((n, pg) => n + pg.candidates.length, 0) ===
      start.pending.reduce((n, pg) => n + pg.candidates.length, 0);
  const pickScenario = (
    id: ScenarioId,
    dataOf: ScenarioDataId = id === "normal" && ai?.tab === "Joined" ? "normalJoined" : id,
  ) => {
    setScenario(id, dataOf);
    setEventRun((n) => n + 1);
  };
  /** Opens an AI view. A scenario it can't show goes back to the normal event. */
  const enterAi = (next: NonNullable<AiState>) => {
    setAi(next);
    const list = SCENARIOS[viewOf(next)];
    // The normal event, untouched, opens Joined's happy path: crew waiting for every open place.
    // After accepting people in Pending, Joined keeps them (the normal event as it is now).
    const want: ScenarioDataId = next.tab === "Joined" ? "normalJoined" : "normal";
    if (untouched && loaded !== want) pickScenario("normal", want);
    else if (!list.includes(scenario)) pickScenario("normal");
  };
  const exitAi = () => {
    setAi(null);
    if (scenario !== "normal") pickScenario("normal");
  };
  /** Another tab keeps the scenario, so people accepted in Pending can be followed to Joined. */
  const setTab = (t: Tab) => {
    if (t === tab) return exitAi();
    setTabRaw(t);
    setAi(null);
    if (BLANK_SCENARIOS.includes(scenario)) pickScenario("normal");
  };
  const pendingCount = pending.reduce((n, pg) => n + pg.candidates.length, 0);
  const counts: Record<Tab, number> = {
    Pending: pendingCount,
    Joined: placed.length + joined.length,
    Rejected: rejected.length,
    Removed: removed.length,
  };
  const inZones = {
    filled: groups.reduce((n, g) => n + zoneFilled(g), 0),
    quota: groups.reduce((n, g) => n + zoneQuota(g), 0),
  };
  // By role, people who joined without a zone count too.
  const inRoles = {
    filled: pending.reduce((n, pg) => n + Math.min(pg.filled, pg.quota), 0),
    quota: pending.reduce((n, pg) => n + pg.quota, 0),
  };
  const unzoned = waitingForZone(joined).length;
  // Everyone has a zone now: the chip is gone, so is its filter.
  useEffect(() => {
    if (joined.length === 0) setNoZoneOnly(false);
  }, [joined.length]);
  const checkedIn = placed.filter((p) => isCheckedIn(p.candidate.id, true)).length;
  const filterGroup = zone ? groups.find((g) => g.id === zone) : undefined;
  const filterZone = zone ? ZONES.find((item) => item.id === zone) : undefined;
  const placedRows = zone ? placed.filter((e) => e.zone === filterGroup?.zone) : placed;
  const aiOn = ai !== null && ai.tab === tab;
  const scenarioView = aiOn
    ? viewOf(ai)
    : {
        off:
          tab === "Pending"
            ? "Start Suggest with AI to pick a scenario"
            : tab === "Joined"
              ? "Start Split into zones with AI to pick a scenario"
              : "Scenarios are only for the AI views in Pending and Joined",
      };

  return (
    <AdminShell active="events">
      <EventHeader active="Applicants" />
      <section className="px-8 py-6">
        <PrototypeBar
          proposal={proposal}
          onProposal={switchProposal}
          view={scenarioView}
          scenario={scenario}
          onScenario={(id) => {
            pickScenario(id);
            // A scenario is a new event: in the zone split, ask again how to split it.
            if (ai?.tab === "Joined") setSplitOpen(true);
          }}
          onReset={() => {
            setAi(null);
            resetDemo();
            forgetIntros();
            setEventRun((n) => n + 1);
            dsToast("success", "Demo data reset", { description: "Back to the normal event" });
          }}
          onWalkthrough={() => {
            // The one for the tab you're on. Split into zones shows again from now on; Suggest with
            // AI opens by itself only the first time, so this doesn't bring it back.
            const kind: IntroKind = tab === "Joined" ? "joined" : "pending";
            if (kind === "joined") setIntroHidden(kind, false);
            setIntro({ kind, go: () => {} });
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Applicant lists" className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  "h-9 rounded-xl border text-sm font-medium transition-colors",
                  tab === t
                    ? "border-[#9645FF] bg-[#F5F3FF] px-6 text-[#9645FF]"
                    : "border-[#94A3B8] bg-transparent px-4 text-[#64748B] hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-6">
            {tab === "Joined" && !aiOn && (
              <div
                className="hidden items-center gap-5 min-[1200px]:flex"
                aria-label="Check-in on the event day"
              >
                <p className="flex items-baseline gap-1.5 text-success">
                  <span className="text-xl font-semibold tabular-nums">{checkedIn}</span>
                  <span className="text-xs font-medium">Checked-in</span>
                </p>
                <span className="h-8 w-px bg-border" />
                <p className="flex items-baseline gap-1.5 text-warning-500">
                  <span className="text-xl font-semibold tabular-nums">
                    {counts.Joined - checkedIn}
                  </span>
                  <span className="text-xs font-medium">Not Checked-in</span>
                </p>
              </div>
            )}
            {tab === "Pending" && (
              <AiTriggerButton
                onClick={() =>
                  withIntro("pending", () =>
                    proposal === 2
                      ? enterAi({ tab: "Pending", mode: "zones" })
                      : setSetupOpen(true),
                  )
                }
                off={
                  aiOn
                    ? "AI mode is already on"
                    : pendingCount === 0
                      ? "No pending applicants"
                      : undefined
                }
              >
                Suggest with AI
              </AiTriggerButton>
            )}
            {/* The chip first, then the button at the end of the row. */}
            {tab === "Joined" && !aiOn && joined.length > 0 && (
              <NoZoneChip
                n={joined.length}
                on={noZoneOnly}
                onToggle={() => setNoZoneOnly(!noZoneOnly)}
                className="-mr-3"
              />
            )}
            {tab === "Joined" && (
              <AiTriggerButton
                onClick={() => withIntro("joined", () => setSplitOpen(true))}
                off={
                  aiOn ? "AI mode is already on" : counts.Joined === 0 ? "No crew yet" : undefined
                }
              >
                Split into zones with AI
              </AiTriggerButton>
            )}
          </div>
        </div>
        <div className="mt-6">
          {tab === "Pending" && !aiOn && (
            <ManualPendingTable
              key={eventRun}
              pending={pending}
              actions={
                <>
                  <ActionButton
                    variant="brand-outline"
                    size="ds-md"
                    off={pendingCount === 0 ? "No pending applicants" : undefined}
                    onClick={() =>
                      dsToast("success", "Profiles downloaded", {
                        description: `${pendingCount} applicant profiles`,
                      })
                    }
                  >
                    <Download className="h-4 w-4" /> Download All Profiles
                  </ActionButton>
                </>
              }
            />
          )}
          {tab === "Pending" && ai?.tab === "Pending" && (
            <AiModeFrame
              info={<NewShareLine />}
              title={ai.mode === "zones" ? "AI suggestions · by zone" : "AI suggestions · by role"}
              progress={
                ai.mode === "zones"
                  ? { ...inZones, noZone: unzoned, inZones: true }
                  : { ...inRoles, noZone: unzoned, inZones: false }
              }
              onRules={() => setRulesOpen(true)}
              onIntro={() => setIntro({ kind: "pending", go: () => {} })}
              onReshuffle={reshuffle}
              reshuffleOff={
                pendingCount === 0
                  ? "No applicants left to reshuffle"
                  : (
                        ai.mode === "zones"
                          ? groups.every(isZoneFull)
                          : inRoles.filled === inRoles.quota
                      )
                    ? "All places are filled"
                    : undefined
              }
              onExit={exitAi}
            >
              <AiPendingByRole
                key={`${aiRun}-${ai.mode}-${eventRun}`}
                mode={ai.mode}
                view={view}
                onView={setView}
                initialQuery={initialQuery}
                notice={ai.mode === "zones" && onlyZone && <OneZoneBanner zone={onlyZone} />}
                handle={suggestions}
              />
            </AiModeFrame>
          )}
          {tab === "Joined" && !aiOn && (
            <div className="flex flex-col gap-4">
              <ManualJoinedTable
                key={eventRun}
                joined={joined}
                placed={placedRows}
                onlyNoZone={noZoneOnly}
                actions={
                  <>
                    <ExportAll count={counts.Joined} />
                  </>
                }
              />
            </div>
          )}
          {tab === "Joined" && ai?.tab === "Joined" && (
            <AiModeFrame
              title="AI zone split"
              progress={{ ...inZones, noZone: unzoned, inZones: true }}
              onRules={() => setRulesOpen(true)}
              onIntro={() => setIntro({ kind: "joined", go: () => {} })}
              onReshuffle={reshuffle}
              reshuffleOff={unzoned === 0 ? "No crew waiting for a zone" : undefined}
              onExit={exitAi}
            >
              {zone && (
                <div className="mb-4">
                  <Button
                    variant="brand-outline"
                    size="ds-36"
                    type="button"
                    onClick={() => navigate({ search: { zone: undefined } })}
                  >
                    Showing{" "}
                    {filterGroup
                      ? `${filterGroup.zone} · ${filterGroup.area}`
                      : filterZone
                        ? `${filterZone.name} · ${filterZone.type}`
                        : "selected zone"}
                    <span className="text-neutral-muted">· Clear filter</span>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              <AiZoneSuggestions
                key={`${aiRun}-${eventRun}`}
                groups={groups}
                joined={joined}
                onPlace={placeInZones}
                split={ai.split ?? "fill"}
                view={view}
                onView={setView}
                initialQuery={initialQuery}
                notice={<>{onlyZone && joined.length > 0 && <OneZoneBanner zone={onlyZone} />}</>}
                handle={suggestions}
              />
            </AiModeFrame>
          )}
          {tab === "Rejected" && (
            <MovedTable
              entries={rejected}
              kind="rejected"
              actions={<ExportAll count={rejected.length} />}
            />
          )}
          {tab === "Removed" && (
            <MovedTable
              entries={removed}
              kind="removed"
              actions={<ExportAll count={removed.length} />}
            />
          )}
        </div>
      </section>
      {intro && (
        <AiIntro
          kind={intro.kind}
          open
          optOut={intro.kind === "joined" || !!intro.auto}
          onClose={() => {
            // Suggest with AI: shown once, it doesn't open by itself again.
            if (intro.kind === "pending") setIntroHidden("pending", true);
            setIntro(null);
          }}
          onStart={() => {
            if (intro.kind === "pending") setIntroHidden("pending", true);
            setIntro(null);
            intro.go();
          }}
        />
      )}
      <SplitDialog
        open={splitOpen}
        canFill={splitOpen && hasPlacesToFill(groups, joined)}
        canRebalance={splitOpen && rebalanceMoves(groups, joined, placed).length > 0}
        onClose={() => setSplitOpen(false)}
        onSplit={(split) => {
          setSplitOpen(false);
          enterAi({ tab: "Joined", split });
        }}
      />
      <SuggestSetupDialog
        open={setupOpen}
        onOpenChange={setSetupOpen}
        onSuggest={(mode) => {
          setSetupOpen(false);
          enterAi({ tab: "Pending", mode });
        }}
      />
      <ScoringRulesDialog open={rulesOpen} onOpenChange={setRulesOpen} />
    </AdminShell>
  );
}
