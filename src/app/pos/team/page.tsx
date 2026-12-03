"use client";

import { HelpCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { posRequest } from "@/lib/pos/client";
import { eventLabels } from "@/lib/pos/language";
import { connectors, milestones, partnerRoles, regions, staffRoles, type Milestone, type Partner, type Region, type Rules, type StaffRole } from "@/lib/pos/workflow";

const panel = "rounded-2xl border border-[#dce6df] bg-white p-5 sm:p-7";
const button = "inline-flex min-h-11 items-center rounded-full bg-[#123d35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#205747] disabled:opacity-50";
const field = "mt-2 min-h-11 w-full rounded-lg border border-[#c5d5ce] bg-[#fbfcfa] px-3 py-2";
const outline = "min-h-11 rounded-full border border-[#c5d5ce] px-4 py-2 text-sm font-semibold text-[#123d35] hover:bg-[#edf4ed] disabled:opacity-50";
const staffNames: Record<StaffRole, string> = { administrator: "Administrator", "regional-manager": "Regional manager", "loan-officer": "Loan officer" };
const roleHelp = "Loan officers review referrals and update milestones. Regional managers review their region’s referrals and manage partner accounts. Administrators can see all regions and edit the demo loan rules.";

type Activity = { event: string; at: string; channels: string[] };
type Message = { from: "lender" | "borrower"; text: string; at: string };
type TeamReferral = { reference: string; region: Region; createdBy: Partner; status: string; milestone?: Milestone; timeline: Activity[]; messages?: Message[] };
type Workspace = {
  role: StaffRole;
  region: Region;
  referrals: TeamReferral[];
  accounts: { id: string; alias: string; role: Partner; region: Region; token: string }[];
  rules: Rules;
};

function HelpTip({ label, children }: { label: string; children: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  return <>
    <button type="button" aria-label={`Help with ${label}`} aria-expanded={open} aria-controls={id} aria-describedby={open ? id : undefined}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        setOpen((shown) => !shown);
      }}
      onBlur={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      className="inline-grid size-11 shrink-0 place-items-center rounded-full text-[#205747] hover:bg-[#edf4ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#205747]">
      <HelpCircle className="size-[18px]" aria-hidden="true" />
    </button>
    <span id={id} hidden={!open} role="status"
      className="absolute left-0 top-full z-10 w-72 max-w-full rounded-xl border border-[#205747] bg-[#123d35] p-3 text-sm leading-relaxed text-white shadow-lg">
      {children}
    </span>
  </>;
}

function Panel({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return <section className={panel}>
    <div className="relative mb-4 flex items-center gap-1">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {help && <HelpTip label={title}>{help}</HelpTip>}
    </div>
    {children}
  </section>;
}

function WorkspaceNavigation({ reference, region, currentRole }: { reference: string; region: Region; currentRole?: StaffRole }) {
  const router = useRouter();
  const search = useSearchParams();
  const [pendingRole, setPendingRole] = useState("");
  const [error, setError] = useState("");

  async function openWorkspace(role: string, nextRegion: string) {
    setPendingRole(role);
    setError("");
    try {
      const { token } = await posRequest<{ token: string }>("/api/pos", { action: "start-staff", role, region: nextRegion });
      const params = new URLSearchParams(search.toString());
      params.set("token", token);
      params.set("region", nextRegion);
      params.set("role", role);
      if (reference) params.set("referral", reference);
      router.push(`/pos/team?${params}`);
    } catch (cause) {
      setError((cause as Error).message);
      setPendingRole("");
    }
  }

  if (currentRole) return <nav id="workspace-roles" aria-label="Demo workspaces" tabIndex={-1} className={panel}>
    <div className="relative flex items-center gap-1">
      <h2 className="text-lg font-semibold">Switch workspace</h2>
      <HelpTip label="team roles">{roleHelp}</HelpTip>
    </div>
    <p className="mb-4 mt-1 text-sm text-[#49635a]">Choose a role to open its workspace. Your demo region stays selected.</p>
    <ul className="grid gap-2 sm:grid-cols-3">
      {staffRoles.map((role) => <li key={role}>
        <button type="button" aria-current={role === currentRole ? "page" : undefined}
          disabled={Boolean(pendingRole) || role === currentRole}
          className={`flex min-h-14 w-full flex-col justify-center rounded-xl border px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#205747] ${role === currentRole ? "border-[#123d35] bg-[#123d35] text-white" : "border-[#c5d5ce] bg-[#fbfcfa] hover:bg-[#edf4ed] disabled:opacity-50"}`}
          onClick={() => void openWorkspace(role, region)}>
          <span className="text-sm font-semibold">{staffNames[role]}</span>
          {role === currentRole && <span className="text-xs text-[#d4e6dc]">Current workspace</span>}
        </button>
      </li>)}
    </ul>
    {pendingRole && <p role="status" className="mt-3 text-sm">Opening workspace…</p>}
    {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
  </nav>;

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void openWorkspace(String(data.get("role")), String(data.get("region")));
  }

  const defaultRole = staffRoles.find((role) => role === search.get("role"));
  return <Panel title="Choose a demo workspace" help={roleHelp}>
    <p className="mb-5 text-sm text-[#49635a]">Select a team role and region. You can switch roles from inside the workspace.</p>
    <form onSubmit={start} className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-medium">Team role
        <select name="role" className={field} defaultValue={defaultRole}>{staffRoles.map((role) => <option key={role} value={role}>{staffNames[role]}</option>)}</select>
      </label>
      <label className="text-sm font-medium">Demo region
        <select name="region" className={field} defaultValue={region}>{regions.map((region) => <option key={region}>{region}</option>)}</select>
      </label>
      {error && <p role="alert" className="text-sm text-red-800 sm:col-span-2">{error}</p>}
      <div><button className={button} disabled={Boolean(pendingRole)}>{pendingRole ? "Opening…" : "Open workspace"}</button></div>
    </form>
  </Panel>;
}

function TeamWorkspace({ token, reference }: { token: string; reference: string }) {
  const [view, setView] = useState<Workspace>();
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState(reference);
  const activityHeading = useRef<HTMLHeadingElement>(null);
  const referralSearch = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackReferral, setFeedbackReferral] = useState<string>();
  const [pending, setPending] = useState(false);
  const url = `/api/pos?view=workspace&token=${encodeURIComponent(token)}`;

  useEffect(() => {
    const controller = new AbortController();
    posRequest<Workspace>(url, undefined, controller.signal).then(setView).catch((cause: Error) => {
      if (!controller.signal.aborted) setError(cause.message);
    });
    return () => controller.abort();
  }, [url]);

  useEffect(() => {
    const heading = activityHeading.current;
    if (!selected || !heading) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "start" });
  }, [selected]);

  async function update(body: (Record<string, unknown> & { reference?: string }) | undefined, message?: string) {
    setPending(true);
    setError("");
    setFeedback("");
    setFeedbackReferral(body?.reference);
    try {
      const response = await posRequest<Workspace>(body ? "/api/pos" : url, body ? { ...body, token } : undefined);
      setView(response);
      setFeedback(message ?? "");
      return true;
    } catch (cause) {
      setError((cause as Error).message);
      return false;
    } finally {
      setPending(false);
    }
  }

  if (!view) return <p role={error ? "alert" : "status"}>{error || "Loading workspace…"}</p>;

  const query = search.trim().toLowerCase();
  const matchingReferrals = view.referrals.filter((item) =>
    [item.reference, item.region, item.createdBy, eventLabels[item.milestone ?? item.status]]
      .some((value) => value?.toLowerCase().includes(query)),
  );
  const referral = matchingReferrals.find(({ reference }) => reference === selected);
  const nextMilestone = referral?.milestone ? milestones[milestones.indexOf(referral.milestone) + 1] : milestones[0];
  const canManageLoans = view.role !== "regional-manager";
  const activity = referral && <>
    <div className="relative flex items-center gap-1">
      <h3 ref={activityHeading} id={`activity-heading-${referral.reference}`} tabIndex={-1}
        className="scroll-mt-6 text-lg font-semibold">Referral activity</h3>
      <HelpTip label="referral activity">Preview queue shows which systems would get an update for each milestone. WhatsApp, CRM, and email updates stay inside the demo.</HelpTip>
    </div>
    <div className="mb-3 flex flex-wrap gap-x-5">
      <button type="button" className="min-h-11 text-sm font-semibold text-[#205747] underline underline-offset-4"
        onClick={() => {
          setSelected("");
          referralSearch.current?.focus({ preventScroll: true });
          referralSearch.current?.scrollIntoView({ block: "center" });
        }}>← Back to referral list</button>
      <a className="inline-flex min-h-11 items-center text-sm font-semibold text-[#205747] underline underline-offset-4" href="#workspace-roles">
        ↑ Back to workspace roles
      </a>
    </div>
    {feedbackReferral === referral.reference && error && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {feedbackReferral === referral.reference && feedback && <p role="status" className="mb-3 rounded-lg bg-[#e4f4e9] p-3 text-sm text-[#205747]">{feedback}</p>}
    <p className="mb-3 break-all text-xs text-[#49635a]">{referral.reference}</p>
    {referral.status === "blend-handoff" && <p className="mb-3 text-sm text-[#49635a]">
      The borrower sees the Blend handoff preview. This workspace records the routing in the referral activity.
    </p>}
    <ul className="space-y-2 text-sm">
      {referral.timeline.map((item, index) => <li key={`${item.event}-${index}`} className="rounded-lg bg-[#f5f6f0] p-3">
        <strong>{eventLabels[item.event]}</strong>
        <p className="mt-1 text-[#49635a]">Preview queue · {item.channels.join(", ")}</p>
      </li>)}
    </ul>
    {canManageLoans && nextMilestone && referral.status === "sample-letter" &&
      <button type="button" className={`${button} mt-4`} disabled={pending}
        onClick={() => update({ action: "milestone", reference: referral.reference, milestone: nextMilestone }, "Milestone saved and demo notifications queued.")}>
        Mark {eventLabels[nextMilestone].toLowerCase()}
      </button>}
    {canManageLoans && <div className="mt-6 border-t border-[#dce6df] pt-5">
      <h3 className="font-semibold">Borrower conversation</h3>
      <p className="mt-1 text-sm text-[#49635a]">Simulated WhatsApp. Messages stay in this demo.</p>
      <ul className="mt-3 space-y-2 text-sm">{referral.messages?.map((message, index) =>
        <li key={`${message.at}-${index}`} className="rounded-lg bg-[#f5f6f0] p-3"><strong className="capitalize">{message.from}</strong> {message.text}</li>)}</ul>
      <form className="mt-3 space-y-3" onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const text = new FormData(form).get("text");
        if (await update({ action: "lender-message", reference: referral.reference, text }, "Demo message saved.")) form.reset();
      }}>
        <label className="block text-sm font-medium">Demo message<textarea className={field} name="text" maxLength={500} required /></label>
        <button className={button} disabled={pending}>Save demo message</button>
      </form>
    </div>}
  </>;

  return <div className="space-y-6">
    <WorkspaceNavigation reference={referral?.reference ?? reference} region={view.region} currentRole={view.role} />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-2xl font-semibold">{staffNames[view.role]}</h2>
        <p className="text-sm text-[#49635a]">{view.role === "administrator" ? "All demo regions" : `${view.region} demo region`}</p>
      </div>
      <button type="button" className={outline} onClick={() => update(undefined, "Workspace refreshed.")} disabled={pending}>Refresh workspace</button>
    </div>
    {!feedbackReferral && error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {!feedbackReferral && feedback && <p role="status" className="rounded-lg bg-[#e4f4e9] p-3 text-sm text-[#205747]">{feedback}</p>}

    <Panel title="Prospective borrowers and referrals">
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="relative flex items-center gap-1">
            <label htmlFor="team-referral-search" className="text-sm font-medium">Find a referral</label>
            <HelpTip label="finding a referral">Paste the reference from your referral links, or try a status like “Under contract.” Select View referral on the matching row to open its activity.</HelpTip>
          </div>
          <input id="team-referral-search" ref={referralSearch} type="search" className={field} placeholder="Search by reference, status, or region"
            value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
        </div>
        {search && <button type="button" className={outline} onClick={() => setSearch("")}>Clear search</button>}
      </div>
      {view.referrals.length === 0 ? <p className="text-sm text-[#49635a]">Create a referral in this region to see it here.</p> :
        matchingReferrals.length === 0 ? <p role="status" className="text-sm text-[#49635a]">No referrals match this search.</p> :
        <ul className="divide-y divide-[#dce6df]">
          {matchingReferrals.map((item) => {
            const isSelected = selected === item.reference;
            const activityId = `referral-activity-${item.reference}`;
            return <li key={item.reference} className="space-y-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">Sample borrower · {eventLabels[item.milestone ?? item.status]}</p>
                  <p className="break-all text-xs text-[#49635a]">{item.region} · {item.createdBy} · {item.reference}</p>
                </div>
                <button type="button" className={outline} aria-expanded={isSelected} aria-controls={activityId}
                  onClick={() => setSelected(isSelected ? "" : item.reference)}>{isSelected ? "Hide referral" : "View referral"}</button>
              </div>
              <section id={activityId} aria-labelledby={isSelected ? `activity-heading-${item.reference}` : undefined}
                hidden={!isSelected} className="rounded-xl border border-[#dce6df] bg-[#fafcf9] p-4 sm:p-5">
                {isSelected && activity}
              </section>
            </li>;
          })}
        </ul>}
    </Panel>

    {view.role !== "loan-officer" && <Panel title="Regional partner accounts"
      help="Add a fictional realtor or builder to try the partner’s view. Open partner workspace opens a new tab so you can return here easily.">
      <form className="grid gap-4 sm:grid-cols-3" onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        if (await update({ action: "add-account", alias: data.get("alias"), role: data.get("role"), region: data.get("region") }, "Partner account created.")) form.reset();
      }}>
        <label className="text-sm font-medium">Fictional account name<input className={field} name="alias" placeholder="Sample Partner" maxLength={80} required /></label>
        <label className="text-sm font-medium">Partner role<select className={field} name="role">{partnerRoles.map((role) => <option key={role}>{role}</option>)}</select></label>
        <label className="text-sm font-medium">Region<select className={field} name="region" defaultValue={view.region}>
          {(view.role === "administrator" ? regions : [view.region]).map((region) => <option key={region}>{region}</option>)}
        </select></label>
        <div className="sm:col-span-3"><button className={button} disabled={pending}>Add regional account</button></div>
      </form>
      <ul className="mt-4 space-y-2 text-sm">
        {view.accounts.map((account) => <li key={account.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f5f6f0] p-3">
          <span>{account.alias} · {account.role} · {account.region}</span>
          <Link className="font-semibold text-[#205747] underline" href={`/pos/partner?token=${encodeURIComponent(account.token)}`}
            target="_blank" rel="noreferrer">Open partner workspace (new tab)</Link>
        </li>)}
      </ul>
    </Panel>}

    {view.role === "administrator" && <Panel title="Signature Expanded product configuration"
      help="The rent multiplier sets how much rent the property needs relative to its expenses. The minimum down payment is a percentage of the property price.">
      <p className="mb-4 text-sm text-[#49635a]">Illustrative parameters apply to future demo submissions. Standard products continue through the Blend handoff.</p>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        void update({ action: "save-rules", minimumRentCoverage: Number(data.get("rent")), minimumDownPaymentPercent: Number(data.get("down")) }, "Illustrative product rules saved.");
      }}>
        <label className="text-sm font-medium">Rent-to-expense multiplier<input name="rent" type="number" min={1} max={5} step={0.01} defaultValue={view.rules.minimumRentCoverage} className={field} required /></label>
        <label className="text-sm font-medium">Minimum down payment (%)<input name="down" type="number" min={0} max={99} step={0.01} defaultValue={view.rules.minimumDownPaymentPercent} className={field} required /></label>
        <div><button className={button} disabled={pending}>Save demo rules</button></div>
      </form>
    </Panel>}

    <Panel title="Systems and delivery">
      <p className="mb-3 text-sm text-[#49635a]">The activity list previews what each system would receive. It does not transmit data.</p>
      <ul className="divide-y divide-[#dce6df] text-sm">
        {connectors.map((connector) => <li key={connector.name} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr_auto]">
          <strong>{connector.name}</strong><span className="text-[#49635a]">{connector.event}</span><span>{connector.mode}</span>
        </li>)}
      </ul>
    </Panel>
    <a className="inline-flex min-h-11 items-center text-sm font-semibold text-[#205747] underline underline-offset-4" href="#workspace-roles">
      ↑ Back to workspace roles
    </a>
  </div>;
}

export default function TeamPage() {
  const search = useSearchParams();
  const token = search.get("token");
  const reference = search.get("referral") ?? "";
  const region = search.get("region") === "West" ? "West" : "East";
  const rolePicker = new URLSearchParams(search.toString());
  rolePicker.delete("token");
  const created = search.get("created");
  const lang = search.get("lang") ?? "en";
  const pos = new URLSearchParams({ lang });
  const receipt = created && new URLSearchParams({ lang, created });
  return <main className="min-h-screen bg-[#f5f6f0] px-5 py-6 text-[#142e28] sm:p-8">
    <div className="mx-auto max-w-5xl space-y-6">
      <nav aria-label="Return to previous step" className="flex flex-wrap gap-2">
        {receipt && <Link href={`/pos?${receipt}`} className={`inline-flex items-center ${outline}`}>← Back to referral links</Link>}
        <Link href={`/pos?${pos}`} className={`inline-flex items-center ${outline}`}>{receipt ? "Mortgage POS" : "← Back to Mortgage POS"}</Link>
        {token && <Link href={`/pos/team?${rolePicker}`} className={`inline-flex items-center ${outline}`}>Change demo region</Link>}
      </nav>
      <header className="mortgage-hero rounded-[1.5rem] p-5 text-white sm:px-7">
        <h1 className="font-serif text-3xl sm:text-4xl">Team workspace</h1>
        <p className="mt-3 text-sm text-[#d4e6dc]">Manage sample referrals, partners, products, and milestones.</p>
      </header>
      {token ? <TeamWorkspace key={token} token={token} reference={reference} /> : <WorkspaceNavigation reference={reference} region={region} />}
    </div>
  </main>;
}
