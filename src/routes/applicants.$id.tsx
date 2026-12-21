import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/ui/why-off";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  FileText,
  Plus,
  Star,
  Stethoscope,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { useCrewMatch } from "@/lib/crew-match/context";
import { initials, type Candidate } from "@/lib/crew-match/data";
import { scoreFactors } from "@/lib/crew-match/score";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/applicants/$id")({
  head: () => ({
    meta: [
      { title: "Applicant Profile · Proline" },
      {
        name: "description",
        content: "Identity, documents, bank and health details for one applicant.",
      },
      { property: "og:title", content: "Applicant Profile · Proline" },
      {
        property: "og:description",
        content: "Identity, documents, bank and health details for one applicant.",
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function useApplicant(id: string): { c?: Candidate; role?: string; status: string } {
  const { pending, joined, placed, rejected, removed } = useCrewMatch();
  for (const pg of pending) {
    const c = pg.candidates.find((x) => x.id === id);
    if (c) return { c, role: pg.role, status: "Pending" };
  }
  const j = joined.find((e) => e.candidate.id === id);
  if (j) return { c: j.candidate, role: j.role, status: "Joined" };
  for (const [list, status] of [
    [placed, "Assigned"],
    [rejected, "Rejected"],
    [removed, "Removed"],
  ] as const) {
    const m = list.find((e) => e.candidate.id === id);
    if (m) return { c: m.candidate, role: m.role, status };
  }
  return { status: "" };
}

function ProfilePage() {
  const { id } = Route.useParams();
  const { c, role, status } = useApplicant(id);
  const [editing, setEditing] = useState(false);
  if (!c) {
    return (
      <AdminShell active="applicants">
        <div className="p-10 text-sm text-neutral-muted">
          Applicant not found.{" "}
          <Link to="/" className="text-primary hover:underline">
            Back to Applicants
          </Link>
        </div>
      </AdminShell>
    );
  }
  // The same numbers the score is built from.
  const facts = c.score != null ? scoreFactors(c.id, c.score) : undefined;
  const v = (label: string, value: string, opts?: { error?: string }) => ({
    label,
    value,
    ...opts,
  });
  return (
    <AdminShell active="applicants">
      <div className="min-h-screen bg-muted/40 pb-28">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 px-6 pt-5 text-sm">
          <Link to="/" className="text-neutral-muted hover:text-foreground">
            Applicants
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-neutral-subtle" />
          <span className="font-medium text-primary">My Applicants</span>
        </nav>

        <div className="mx-6 mt-4 flex flex-wrap items-center gap-6 rounded-surface bg-sidebar-gradient px-7 py-4 text-primary-foreground">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-pill border-4 border-primary-foreground/20 bg-primary-foreground/10 text-2xl font-semibold">
            {initials(c.name)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-medium">{c.name}</h1>
              <span className="rounded-pill bg-success px-3 py-0.5 text-xs font-medium">
                Verified
              </span>
              {!editing && status === "Assigned" && (
                <span className="rounded-pill bg-success px-3 py-0.5 text-xs font-medium">
                  Assigned
                </span>
              )}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-primary-foreground/80">
              <span>Id {c.staffId}</span>
              <span>·</span>
              <span>Role: {role}</span>
              <span>·</span>
              <Star className="h-4 w-4 fill-current" />
              <span className="font-medium text-primary-foreground">
                {facts ? facts.rating.toFixed(1) : "–"}
              </span>
            </p>
            <div className="mt-2 flex gap-8">
              {[
                [facts ? String(facts.pastRole) : "–", `Events as ${role}`],
                ["0h 00m", "Working Hours"],
                [facts ? `${facts.attendance}%` : "–", "Attendance"],
              ].map(([n, l]) => (
                <div key={l}>
                  <div className="text-xl font-semibold">{n}</div>
                  <div className="text-xs text-primary-foreground/80">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            <Button variant="neutral" size="icon" type="button" aria-label="Download profile">
              <Download className="h-4 w-4" />
            </Button>
            <ActionButton
              variant="neutral"
              size="ds-md"
              off={editing ? "You're already editing this profile" : undefined}
              onClick={() => setEditing(true)}
            >
              Edit Profile
            </ActionButton>
            <Button variant="neutral" size="ds-md" type="button">
              Pending Requests
            </Button>
            <Button variant="danger" size="ds-md" type="button">
              Block Applicant
            </Button>
          </div>
        </div>

        <div className="mx-6 mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col gap-4">
            <Card title="Contact Person">
              {!editing && (
                <p className="mb-3 flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-warning">
                  <AlertTriangle className="h-4 w-4" />
                  Fields marked with a red dot are mandatory
                </p>
              )}
              <Section
                title="Identity"
                editing={editing}
                fields={[
                  v("Name English", c.name),
                  v("Arabic Name", "محمد سالم با عمر"),
                  v("Nationality", c.nationality),
                  v("Age", "38"),
                  v("National ID", "9919472854"),
                ]}
              />
              <Section
                title="Date of birth"
                editing={editing}
                fields={[v("Gregorian", "30 August 1993"), v("Hijri", "12 Rabia-Awwal 1414")]}
              />
              <Section
                title="Physical Details"
                editing={editing}
                fields={[v("Weight", "70 Kg"), v("Height", "165 Cm")]}
              />
              <Section
                title="Residency ID"
                editing={editing}
                last
                fields={[
                  v("Iqama Number", "2129472854"),
                  v("Iqama Expiry", "12 Rabia-Awwal 1414", { error: "Iqama is Expired" }),
                  v("Matloob No.", "2129472854"),
                ]}
              />
              <div className="mt-4 flex gap-3 rounded-lg border border-border bg-muted/40 p-4">
                <IconTile>
                  <FileText className="h-4 w-4" />
                </IconTile>
                <div className="flex-1">
                  <p className="text-sm text-neutral-muted">Company Worked with</p>
                  {editing ? (
                    <input
                      defaultValue="Al Faisal Facilities Management Co."
                      className={inputCls + " mt-2"}
                    />
                  ) : (
                    <p className="mt-1 text-sm font-medium">Al Faisal Facilities Management Co.</p>
                  )}
                </div>
              </div>
            </Card>
            <Card title="Health & Accessibility">
              <div className="flex flex-col gap-4">
                <Health
                  editing={editing}
                  title="Has Medical Condition / Disease"
                  label="Medical Condition Details"
                  value="Mild asthma — carries a personal inhaler, needs access to shaded rest areas during outdoor shifts."
                  options={["Azma", "Diabetes", "Pressure"]}
                />
                <Health
                  editing={editing}
                  title="Has Disability"
                  label="Disability Details"
                  value="No Disability"
                  options={["Mobility", "Visual", "Hearing"]}
                />
              </div>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <Card title="Profile Completeness">
              <div className="flex items-start justify-between rounded-lg bg-muted/50 p-4">
                <div>
                  <div className="text-lg font-semibold text-primary">78%</div>
                  <div className="text-xs text-neutral-muted">Complete</div>
                </div>
                <span className="text-xs font-medium text-destructive">3 fields missing</span>
              </div>
              <div className="mt-3 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                <p className="font-medium">Missing required fields</p>
                <p className="mt-1">Certificates · Academic Qualification · Iqama is expired</p>
              </div>
            </Card>
            <Card title="Documents">
              <div className="flex flex-col gap-3">
                <Doc
                  name="CV / Resume"
                  meta="PDF · 1.2 Mb"
                  action={<ArrowDown className="h-4 w-4 text-primary" />}
                />
                <Doc
                  muted
                  name="Certificates"
                  meta="Not provided — required"
                  action={editing ? <Plus className="h-4 w-4 text-neutral-subtle" /> : null}
                />
                <Doc
                  muted
                  name="Academic Qualification"
                  meta="Not provided"
                  action={editing ? <Plus className="h-4 w-4 text-neutral-subtle" /> : null}
                />
              </div>
            </Card>
            <Card title="Bank Information">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
                <IconTile>
                  <CreditCard className="h-4 w-4" />
                </IconTile>
                <div>
                  <p className="text-xs text-neutral-subtle">Bank Name</p>
                  <p className="text-sm font-medium">Saudi National Bank (SNB)</p>
                </div>
              </div>
              <p className="mt-4 text-xs text-neutral-subtle">Iban Number</p>
              <div className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-3 text-xs">
                Sa3910000001110036805924O7 <Copy className="h-3.5 w-3.5 text-neutral-subtle" />
              </div>
              <p className="mt-4 text-xs text-neutral-subtle">Account Holder</p>
              <p className="mt-1 text-sm font-medium">{c.name}</p>
            </Card>
            <Card title="Personal Information">
              <div className="grid grid-cols-2 gap-4">
                <Field editing={editing} label="Education Level" value="High School" />
                <Field editing={editing} label="Fields Of Study" value="Marketing" />
              </div>
              <p className="mt-5 text-base text-neutral-muted">Language Skills</p>
              <Lang name="English" level="Intermediate" n={3} tone="primary" />
              <Lang name="Arabic" level="Native" n={5} tone="success" />
            </Card>
          </div>
        </div>
      </div>
      {editing && (
        <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-between border-t border-border bg-background px-6 py-4 md:left-60">
          <Button
            variant="neutral-ghost"
            size="ds-lg"
            type="button"
            onClick={() => setEditing(false)}
          >
            Cancel
          </Button>
          <Button variant="brand" size="ds-lg" type="button" onClick={() => setEditing(false)}>
            Save Changes
          </Button>
        </div>
      )}
    </AdminShell>
  );
}

const inputCls =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-card border border-border bg-background">
      <h2 className="border-b border-border bg-muted/50 px-6 py-4 text-sm font-medium">{title}</h2>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  editing,
  error,
}: {
  label: string;
  value: string;
  editing: boolean;
  error?: string;
}) {
  return (
    <div>
      <p className="text-sm text-neutral-muted">{label}</p>
      {editing ? (
        <>
          <input
            defaultValue={value}
            className={cn(inputCls, "mt-1.5", error && "border-destructive")}
          />
          {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
        </>
      ) : (
        <p className="mt-1.5 flex items-center gap-3 text-sm font-medium">
          {value}
          {error && (
            <span className="rounded-pill bg-destructive/10 px-2.5 py-0.5 text-xs font-normal text-destructive">
              Expired
            </span>
          )}
        </p>
      )}
    </div>
  );
}

function Section({
  title,
  fields,
  editing,
  last,
}: {
  title: string;
  fields: { label: string; value: string; error?: string }[];
  editing: boolean;
  last?: boolean;
}) {
  return (
    <div className={cn("py-4", !last && "border-b border-border")}>
      <p className="mb-3 text-base text-neutral-muted">{title}</p>
      <div className="grid grid-cols-2 gap-x-6 gap-y-4">
        {fields.map((f) => (
          <Field key={f.label} editing={editing} {...f} />
        ))}
      </div>
    </div>
  );
}

function IconTile({ children, muted }: { children: ReactNode; muted?: boolean | undefined }) {
  return (
    <div
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
        muted ? "bg-muted text-neutral-subtle" : "bg-primary-subtle text-primary",
      )}
    >
      {children}
    </div>
  );
}

function Doc({
  name,
  meta,
  action,
  muted,
}: {
  name: string;
  meta: string;
  action: ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
      <IconTile muted={muted}>
        <FileText className="h-4 w-4" />
      </IconTile>
      <div className="flex-1">
        <p className={cn("text-sm", muted ? "text-neutral-muted" : "font-medium")}>{name}</p>
        <p className="text-xs text-neutral-subtle">{meta}</p>
      </div>
      {action && (
        <Button variant="neutral-ghost" size="icon-sm" type="button">
          {action}
        </Button>
      )}
    </div>
  );
}

function Health({
  title,
  label,
  value,
  options,
  editing,
}: {
  title: string;
  label: string;
  value: string;
  options: string[];
  editing: boolean;
}) {
  const [on, setOn] = useState(true);
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex items-center gap-3">
        {editing && (
          <IconTile>
            <Stethoscope className="h-4 w-4" />
          </IconTile>
        )}
        <p className="flex-1 text-sm font-medium">{title}</p>
        {editing && <Switch checked={on} onCheckedChange={setOn} aria-label={title} />}
      </div>
      {editing ? (
        on && (
          <div className="mt-3">
            <p className="text-sm text-neutral-muted">{label}</p>
            <select defaultValue="" className={cn(inputCls, "mt-1.5 border-primary")}>
              <option value="" disabled>
                Choose one
              </option>
              {options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </div>
        )
      ) : (
        <div className="mt-3 flex gap-3 rounded-lg border border-border bg-background p-3">
          <IconTile>
            <Stethoscope className="h-4 w-4" />
          </IconTile>
          <div>
            <p className="text-sm text-neutral-muted">{label}</p>
            <p className="mt-1 text-sm font-medium">{value}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Lang({
  name,
  level,
  n,
  tone,
}: {
  name: string;
  level: string;
  n: number;
  tone: "primary" | "success";
}) {
  return (
    <div className="mt-3">
      <div className="flex justify-between text-sm">
        <span>{name}</span>
        <span className={cn("text-xs", tone === "primary" ? "text-primary" : "text-success")}>
          {level}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 rounded-pill",
              i < n ? (tone === "primary" ? "bg-primary" : "bg-success") : "bg-neutral-border",
            )}
          />
        ))}
      </div>
    </div>
  );
}
