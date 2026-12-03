"use client";

import Link from "next/link";
import { ArrowRight, Building2, FileText, Link2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { HelpTip } from "@/components/pos/HelpTip";
import { formatUsd, needsStandardHandoff, sampleScenario, type ReferralStatus, type Scenario } from "@/lib/pos/scenario";
import { posRequest as request } from "@/lib/pos/client";
import { eventLabels, language, languages, translate, type Language } from "@/lib/pos/language";
import { defaultProduct, partnerRoles, products, regions, type Milestone, type Partner } from "@/lib/pos/workflow";

type CreatedReferral = {
  reference: string;
  borrowerToken: string;
  partnerToken: string;
  builderToken: string | null;
};
type ReferralLinks = CreatedReferral & { region: string };
const referralLinksKey = "mortgage-pos-referral-links";
const subscribeToReferralLinks = () => () => {};
const emptyReferralLinks = () => null;

function readReferralLinks(reference: string | null) {
  try {
    return reference ? sessionStorage.getItem(`${referralLinksKey}:${reference}`) : null;
  } catch {
    return null;
  }
}
type ReferralView = {
  reference: string;
  role: Partner | "borrower";
  status: ReferralStatus;
  submission?: { scenario: Scenario };
  milestone?: Milestone;
  timeline: { event: string; at: string }[];
  messages?: { from: "borrower" | "lender"; text: string; at: string }[];
  shareWithRealtor?: boolean;
  blendUrl?: string;
  servicingUrl?: string;
};

const primary = "inline-flex items-center justify-center min-h-11 gap-2 rounded-full bg-[#123d35] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#205747] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#32765e] disabled:opacity-50";
const secondary = "inline-flex items-center justify-center min-h-11 rounded-full border border-[#cad9d2] px-4 py-2.5 text-sm font-semibold text-[#123d35] transition-colors hover:bg-[#ebf2ed] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#32765e] disabled:opacity-50";
const fieldStyle = "mt-2 min-h-11 w-full rounded-xl border border-[#c5d5ce] bg-[#fbfcfa] px-3 py-2.5 text-[#142e28] focus:border-[#32765e] focus:outline-2 focus:outline-offset-1 focus:outline-[#32765e]";
const statuses: Record<ReferralStatus, { title: string; detail: string }> = {
  invited: { title: "Awaiting borrower intake", detail: "The borrower can open their invitation and submit a demo scenario." },
  "sample-letter": { title: "Sample pre-approval ready", detail: "The scenario passed the illustrative rental income and closing funds checks." },
  "blend-handoff": { title: "Continue in Blend", detail: "This scenario follows the standard application flow in Blend, with Encompass downstream." },
  review: { title: "Loan officer review", detail: "The scenario needs review against the demo rules for rent, down payment, and closing funds." },
};
const outcomeHelp: Partial<Record<ReferralStatus, string>> = {
  "sample-letter": "Click Download sample PDF to see the sample letter. To try the builder view, return to the referral links and open Linked builder view.",
  "blend-handoff": "This result previews the standard application handoff. Return to Mortgage POS and create another referral to try a different scenario.",
  review: "This sample needs loan officer review. From the referral links, select Find this referral in Team workspace.",
};

function useLanguage() {
  const locale = language(useSearchParams().get("lang"));
  return { locale, t: (key: string) => translate(locale, key) };
}

function Section({ children }: { children: ReactNode }) {
  return <section className="space-y-6 rounded-[1.5rem] border border-[#dce6df] bg-white p-5 shadow-[0_12px_45px_-30px_#123d3566] sm:p-8">{children}</section>;
}

function FlowHelp({ topic, help }: { topic: string; help: string }) {
  const { t } = useLanguage();
  return <HelpTip label={t("Help with {topic}").replace("{topic}", t(topic))}>{t(help)}</HelpTip>;
}

function ErrorMessage({ message }: { message: string }) {
  const { t } = useLanguage();
  return message ? <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{t(message)}</p> : null;
}

function InvitationLink({ label, token, hint, featured = false }: { label: string; token: string; hint?: string; featured?: boolean }) {
  const { locale, t } = useLanguage();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const path = `/pos?token=${encodeURIComponent(token)}&lang=${locale}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce6df] px-4 py-3 ${featured ? "bg-[#edf4ed]" : "bg-[#fafcf9]"}`}>
    <div className="min-w-0 flex-1 basis-48">
      <a href={path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold text-[#205747] underline underline-offset-4">
        {t(label)} <ArrowRight aria-hidden="true" className="size-4" />
      </a>
      {hint && <p className="mt-1 text-sm text-[#49635a]">{t(hint)}</p>}
    </div>
    <button type="button" onClick={copy} className={secondary} aria-label={`${t("Copy link")} · ${t(label)}`}>{t(copyState === "copied" ? "Copied" : "Copy link")}</button>
    {copyState === "failed" && <p role="status" className="w-full text-sm text-[#49635a]">{t("Open the link to copy its address from the browser.")}</p>}
  </div>;
}

function CreateReferral() {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const receiptReference = useSearchParams().get("created");
  const savedLinks = useSyncExternalStore(subscribeToReferralLinks, () => readReferralLinks(receiptReference), emptyReferralLinks);
  const [role, setRole] = useState<Partner>("realtor");
  const [newLinks, setNewLinks] = useState<{ receipt: ReferralLinks; canReturn: boolean }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  let restoredLinks: ReferralLinks | undefined;
  try {
    const saved = savedLinks ? JSON.parse(savedLinks) as ReferralLinks : undefined;
    if (saved?.reference === receiptReference) restoredLinks = saved;
  } catch {
    // A missing or invalid browser receipt leaves the referral form available.
  }
  const created = newLinks?.receipt ?? restoredLinks;
  const canReturnToLinks = newLinks?.canReturn ?? Boolean(restoredLinks);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const region = String(data.get("region"));
      const links = await request<CreatedReferral>("/api/pos", {
        action: "create", createdBy: role, linkBuilder: data.has("linkBuilder"), region,
      });
      const receipt = { ...links, region };
      let canReturn = false;
      try {
        sessionStorage.setItem(`${referralLinksKey}:${receipt.reference}`, JSON.stringify(receipt));
        window.history.replaceState(null, "", `/pos?${new URLSearchParams({ lang: locale, created: links.reference })}`);
        canReturn = true;
      } catch {
        // The referral remains available on this page if browser storage is disabled.
      }
      setNewLinks({ receipt, canReturn });
    } catch (cause) {
      setError(String((cause as Error).message));
    } finally {
      setPending(false);
    }
  }

  return (
    <Section>
      {created ? <>
        <div>
          <div className="relative flex items-center gap-1">
            <h2 className="text-[1.8rem] leading-tight font-semibold tracking-tight">{t("Referral created")}</h2>
            <FlowHelp topic="Referral created" help="Open Borrower intake first. It opens in a new tab so you can return here for the builder, partner, and Team workspace links." />
          </div>
          <p className="mt-1 break-all text-sm text-[#49635a]">{t("Reference")} {created.reference}</p>
        </div>
        <InvitationLink label="Borrower intake" token={created.borrowerToken} featured
          hint="Start here to enter the property figures and review the loan scenario." />
        <InvitationLink label="Partner status" token={created.partnerToken}
          hint="Track the referral as the referring partner." />
        {created.builderToken && <InvitationLink label="Linked builder view" token={created.builderToken}
          hint="See the builder’s limited view and download the sample letter when ready." />}
        <div className="flex flex-wrap gap-3">
          <Link href={`/pos/team?${new URLSearchParams({
            referral: created.reference, region: created.region, lang: locale,
            ...(canReturnToLinks && { created: created.reference }),
          })}`} target={canReturnToLinks ? undefined : "_blank"} rel="noreferrer" className={secondary}>
            {t("Find this referral in Team workspace")}
          </Link>
          <button type="button" onClick={() => {
            setNewLinks(undefined);
            router.replace(`/pos?lang=${locale}`, { scroll: false });
          }} className={secondary}>{t("Create another referral")}</button>
        </div>
      </> : <>
        <div>
          <div className="relative flex items-center gap-1">
            <h2 className="text-[1.8rem] leading-tight font-semibold tracking-tight">{t("Create a referral")}</h2>
            <FlowHelp topic="Create a referral" help="For the walkthrough, choose Realtor and East, leave the builder box checked, then click Create referral." />
          </div>
          <p className="mt-1 text-sm text-[#49635a]">{t("Create an invitation for a sample borrower and open partner tracking.")}</p>
        </div>
        <form onSubmit={create} className="space-y-5">
          <label className="block text-sm font-medium">{t("Referring partner")}
            <select className={fieldStyle} value={role} onChange={(event) => setRole(event.currentTarget.value as Partner)}>
              <option value="realtor">{t("Realtor")}</option>
              <option value="builder">{t("Builder")}</option>
            </select>
          </label>
          <label className="block text-sm font-medium">{t("Demo region")}
            <select className={fieldStyle} name="region">{regions.map((region) => <option key={region} value={region}>{t(region)}</option>)}</select>
          </label>
          {role === "realtor" && <label className="flex items-center gap-3 text-sm font-medium">
            <input type="checkbox" className="size-4 shrink-0 accent-[#205747]" name="linkBuilder" defaultChecked /> {t("Link a builder to this referral")}
          </label>}
          <ErrorMessage message={error} />
          <button className={primary} disabled={pending}>{t(pending ? "Creating…" : "Create referral")} <ArrowRight aria-hidden="true" className="size-4" /></button>
        </form>
      </>}
    </Section>
  );
}

const amountFields = [
  ["price", "Purchase price"],
  ["downPayment", "Down payment"],
  ["closingCosts", "Estimated closing costs"],
  ["monthlyRent", "Expected monthly rent"],
  ["monthlyExpenses", "Expected monthly expenses"],
] as const;

function BorrowerIntake({ token, onSubmit }: { token: string; onSubmit: (view: ReferralView) => void }) {
  const { locale, t } = useLanguage();
  const [scenario, setScenario] = useState(sampleScenario);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const standardMortgage = needsStandardHandoff(scenario);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const submission = standardMortgage
        ? { ...sampleScenario, product: scenario.product, purpose: scenario.purpose, creditReview: scenario.creditReview }
        : scenario;
      const view = await request<ReferralView>("/api/pos", { action: "submit", token, scenario: submission });
      onSubmit(view);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Section>
      <div>
        <div className="relative flex items-center gap-1">
          <h2 className="text-[1.8rem] leading-tight font-semibold tracking-tight">{t("Borrower intake")}</h2>
          <FlowHelp topic="Borrower intake" help="Keep Signature Expanded and Rental investment to try the sample pre-approval. Choose Primary residence to preview the standard application handoff." />
        </div>
        <p className="mt-1 text-sm text-[#49635a]">{t("Use the prefilled amounts to follow the walkthrough. You can also edit them to try another scenario.")}</p>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">{t("Loan product")}
            <select className={fieldStyle} value={scenario.product ?? defaultProduct} onChange={(event) => {
              setScenario({ ...scenario, product: event.currentTarget.value as Scenario["product"] });
            }}>
              {products.map((product) => <option key={product.id} value={product.id}>{t(product.label)}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium">{t("Property use")}
            <select className={fieldStyle} value={scenario.purpose} onChange={(event) => {
              const purpose = event.currentTarget.value as Scenario["purpose"];
              setScenario({ ...scenario, purpose });
            }}>
              <option value="investment">{t("Rental investment")}</option>
              <option value="primary">{t("Primary residence")}</option>
            </select>
          </label>
          {!standardMortgage && amountFields.map(([key, label]) => <label key={key} className="block text-sm font-medium">{t(label)} (USD)
            <input className={fieldStyle} type="number" inputMode="decimal" required min={key === "price" ? 0.01 : 0} max={100000000} step="0.01"
              value={Number.isNaN(scenario[key]) ? "" : scenario[key]} onChange={(event) => {
                const amount = event.currentTarget.valueAsNumber;
                setScenario({ ...scenario, [key]: amount });
              }} />
          </label>)}
        </div>
        {!standardMortgage && <><dl className="grid gap-4 rounded-xl bg-[#edf4ed] p-4 sm:grid-cols-3">
          {([
            ["Estimated cash to close", scenario.downPayment + scenario.closingCosts],
            ["Illustrative loan amount", scenario.price - scenario.downPayment],
            ["Rent less expenses", scenario.monthlyRent - scenario.monthlyExpenses],
          ] as const).map(([label, amount]) => <div key={label}>
            <dt className="text-sm text-[#49635a]">{t(label)}</dt>
            <dd className="mt-1 font-bold tabular-nums text-[#123d35]">{Number.isFinite(amount) ? formatUsd(amount, locale) : "—"}</dd>
          </div>)}
        </dl>
        <label className="flex items-center gap-3 text-sm font-medium">
          <input type="checkbox" className="size-4 shrink-0 accent-[#205747]" checked={scenario.fundsConfirmed} onChange={(event) => setScenario({ ...scenario, fundsConfirmed: event.currentTarget.checked })} />
          {t("Sample borrower confirms funds for closing")}
        </label></>}
        <label className="flex items-center gap-3 text-sm font-medium">
          <input type="checkbox" className="size-4 shrink-0 accent-[#205747]" checked={scenario.creditReview} onChange={(event) => setScenario({ ...scenario, creditReview: event.currentTarget.checked })} />
          {t("This scenario requires a credit review")}
        </label>
        <ErrorMessage message={error} />
        <div className="relative flex flex-wrap items-center gap-1">
          <button className={primary} disabled={pending}>{t(pending ? "Submitting…" : "Review demo scenario")} <ArrowRight aria-hidden="true" className="size-4" /></button>
          <FlowHelp topic="Review demo scenario" help={standardMortgage
            ? "Click Review demo scenario to see the standard application handoff preview."
            : "For the sample pre-approval, check Sample borrower confirms funds for closing above. Then click Review demo scenario."} />
        </div>
      </form>
    </Section>
  );
}

function Messages({ messages, locale }: { messages: NonNullable<ReferralView["messages"]>; locale: Language }) {
  return <ul className="space-y-2 text-sm">
    {messages.map((message, index) => <li key={`${message.at}-${index}`} className="rounded-lg bg-[#f5f6f0] p-3">
      <strong>{translate(locale, message.from === "lender" ? "Lender" : "Borrower")}</strong> {message.text}
    </li>)}
  </ul>;
}

const faq = [
  ["What happens next?", "Review the referral status and milestones on this page. A loan officer can help with the next step."],
  ["What information should I prepare?", "For a rental investment, gather the price, expected rent and expenses, and funds available at closing."],
] as const;

function BorrowerTools({ token, view, onChange }: { token: string; view: ReferralView; onChange: (view: ReferralView) => void }) {
  const { locale, t } = useLanguage();
  const [links, setLinks] = useState<Partial<Record<Partner, string>>>({});
  const [answer, setAnswer] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function send<T>(body: object) {
    setError("");
    setPending(true);
    try {
      return await request<T>("/api/pos", { ...body, token });
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  return <Section>
    <h2 className="text-xl font-semibold">{t("Link a partner")}</h2>
    <div className="flex flex-wrap gap-2">
      {partnerRoles.map((role) => <button key={role} type="button" className={secondary} disabled={pending} onClick={async () => {
        const response = await send<{ token: string }>({ action: "link-partner", role });
        if (response) setLinks((current) => ({ ...current, [role]: response.token }));
      }}>{t(role === "realtor" ? "Realtor" : "Builder")}</button>)}
    </div>
    {partnerRoles.map((role) => links[role] && <InvitationLink key={role}
      label={role === "realtor" ? "Realtor connection" : "Builder connection"} token={links[role]} />)}

    <div className="space-y-4 border-t border-[#dce6df] pt-5">
      <h2 className="text-xl font-semibold">{t("Borrower communications")}</h2>
      <p className="text-sm text-[#49635a]">{t("Simulated WhatsApp inbox. Messages stay in this demo.")}</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-[#205747]" checked={view.shareWithRealtor ?? false} disabled={pending}
          onChange={async (event) => {
            const next = await send<ReferralView>({ action: "share-conversation", share: event.currentTarget.checked });
            if (next) onChange(next);
          }} />
        {t("Allow the linked realtor to view this conversation")}
      </label>
      <Messages messages={view.messages ?? []} locale={locale} />
      <form className="space-y-3" onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const text = new FormData(form).get("text");
        const next = await send<ReferralView>({ action: "borrower-message", text });
        if (next) {
          onChange(next);
          form.reset();
        }
      }}>
        <label className="block text-sm font-medium">{t("Demo message")}<textarea className={fieldStyle} name="text" required maxLength={500} /></label>
        <button className={secondary} disabled={pending}>{t("Save message")}</button>
      </form>
    </div>
    <div className="space-y-3 border-t border-[#dce6df] pt-5">
      <h2 className="text-xl font-semibold">{t("Demo chatbot")}</h2>
      <div className="flex flex-wrap gap-2">
        {faq.map(([question, reply]) => <button key={question} type="button" className={secondary} onClick={() => setAnswer(reply)}>{t(question)}</button>)}
      </div>
      {answer && <p role="status" className="rounded-lg bg-[#edf4ed] p-3 text-sm">{t(answer)}</p>}
    </div>
    <ErrorMessage message={error} />
  </Section>;
}

function ReferralStatusView({ token }: { token: string }) {
  const { locale, t } = useLanguage();
  const [view, setView] = useState<ReferralView>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    request<ReferralView>(`/api/pos?token=${encodeURIComponent(token)}`, undefined, controller.signal)
      .then(setView)
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause.message);
      });
    return () => controller.abort();
  }, [token]);

  async function refresh() {
    setPending(true);
    setError("");
    try {
      setView(await request<ReferralView>(`/api/pos?token=${encodeURIComponent(token)}`));
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  if (!view) return <Section>{error ? <ErrorMessage message={error} /> : <p role="status">{t("Loading referral…")}</p>}</Section>;
  if (view.role === "borrower" && view.status === "invited") return <>
    <BorrowerIntake token={token} onSubmit={setView} />
    <BorrowerTools token={token} view={view} onChange={setView} />
  </>;

  const status = statuses[view.status];
  const help = outcomeHelp[view.status];
  const statusTone = {
    invited: "bg-[#edf4ed] text-[#205747]",
    "sample-letter": "bg-[#e4f4e9] text-[#205747]",
    "blend-handoff": "bg-[#e8f0f5] text-[#1c5169]",
    review: "bg-[#fbefdc] text-[#704719]",
  }[view.status];
  return (
    <>
    <Section>
      <p className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusTone}`}>{t({ borrower: "Borrower view", realtor: "Realtor view", builder: "Builder view" }[view.role])}</p>
      <div aria-live="polite">
        <div className="relative flex items-center gap-1">
          <h2 className="text-[1.8rem] leading-tight font-semibold tracking-tight">{t(status.title)}</h2>
          {help && <FlowHelp topic={status.title} help={help} />}
        </div>
        <p className="mt-2 text-[#49635a]">{t(view.role === "borrower" || view.status === "invited" || view.status === "blend-handoff"
          ? status.detail
          : "Track the referral and access the sample letter when it is available.")}</p>
      </div>
      <p className="break-all text-sm text-[#49635a]">{t("Reference")} {view.reference}</p>
      {view.submission && view.status !== "blend-handoff" && <p className="text-sm font-medium">
        {t("Estimated cash to close")} {formatUsd(view.submission.scenario.downPayment + view.submission.scenario.closingCosts, locale)}
      </p>}
      <div className="flex flex-wrap gap-3">
        {view.status === "sample-letter" && <a className={primary} href={`/api/pos?token=${encodeURIComponent(token)}&document=letter&lang=${locale}`}><FileText aria-hidden="true" className="size-4" /> {t("Download sample PDF")}</a>}
        {view.blendUrl && <a className={primary} href={view.blendUrl} rel="noreferrer">{t("Continue in Blend")}</a>}
        {view.servicingUrl && <a className={primary} href={view.servicingUrl} rel="noreferrer">{t("Servicing and payment setup")}</a>}
        <button onClick={refresh} className={secondary} disabled={pending}>{t(pending ? "Refreshing…" : "Refresh status")}</button>
      </div>
      {view.status === "blend-handoff" && !view.blendUrl && view.role === "borrower" && <p className="text-sm text-[#49635a]">{t("Handoff preview. No live destination is configured.")}</p>}
      {view.milestone === "closed" && view.role === "borrower" && !view.servicingUrl &&
        <p className="text-sm text-[#49635a]">{t("Servicing preview after closing")}</p>}
      <ErrorMessage message={error} />
    </Section>
    <Section>
      <h2 className="text-xl font-semibold">{t("Loan milestones")}</h2>
      <ol className="space-y-2 text-sm">
        {view.timeline.map((item, index) => (
          <li key={`${item.event}-${index}`} className="flex flex-wrap justify-between gap-2 rounded-lg bg-[#f5f6f0] p-3">
            <strong>{t(eventLabels[item.event] ?? item.event)}</strong>
            <time className="text-[#49635a]" dateTime={item.at}>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(item.at))}</time>
          </li>
        ))}
      </ol>
    </Section>
    {view.role === "borrower" && view.status !== "blend-handoff" && <BorrowerTools token={token} view={view} onChange={setView} />}
    {view.role === "realtor" && view.messages && <Section>
      <h2 className="text-xl font-semibold">{t("Borrower communications")}</h2>
      <Messages messages={view.messages} locale={locale} />
    </Section>}
    </>
  );
}

const walkthrough = [
  { icon: Link2, title: "Share an intake link", detail: "Create a referral as a realtor or builder and open the borrower invitation." },
  { icon: Building2, title: "Review the property scenario", detail: "Use the sample figures to see estimated cash to close and the rental income check." },
  { icon: FileText, title: "Open the partner view", detail: "Check the referral status and download the sample letter when it’s ready." },
];

export default function PosPage() {
  const search = useSearchParams();
  const router = useRouter();
  const { locale, t } = useLanguage();
  const token = search.get("token");
  return (
    <main lang={locale} className="min-h-screen bg-[#f5f6f0] font-sans text-[#142e28] selection:bg-[#c9e9cf]">
      <header className="border-b border-[#dce6df] bg-white">
        <nav aria-label="Demo navigation" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href={`/pos?lang=${locale}`} className="inline-flex items-center gap-3 font-bold tracking-tight text-[#123d35]">
            <span className="grid size-9 place-items-center rounded-xl bg-[#123d35] text-white">
              <Building2 aria-hidden="true" className="size-4" />
            </span>
            {t("Mortgage POS")}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="pos-language">Language / Idioma</label>
            <select id="pos-language" value={locale} className="min-h-11 rounded-full border border-[#dce6df] px-3 text-sm font-semibold"
              onChange={(event) => {
                const next = new URLSearchParams(search.toString());
                next.set("lang", event.currentTarget.value);
                router.replace(`/pos?${next.toString()}`, { scroll: false });
              }}>
              {Object.entries(languages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            {!token && <Link href="/pos/team" className={secondary}>{t("Team workspace")}</Link>}
          </div>
        </nav>
      </header>
      <div className="mx-auto max-w-6xl space-y-6 px-5 py-6 sm:space-y-8 sm:px-8 sm:py-8">
        <div className={`mortgage-hero rounded-[1.5rem] px-5 py-8 text-white sm:px-10 ${token ? "sm:py-9" : "sm:py-13"}`}>
          <p className="text-sm font-semibold text-[#c6e5cd]">Signature Expanded</p>
          <h1 className={`mt-3 max-w-3xl font-serif leading-[1.02] font-normal tracking-tight ${token ? "text-3xl sm:text-5xl" : "text-[2.65rem] sm:text-[4.25rem]"}`}>
            {t("Partner referrals & pre-approval")}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#d4e6dc] sm:text-base">
            {t("Business-purpose loan demo using synthetic data and illustrative rules.")}
          </p>
        </div>
        {token ? <ReferralStatusView key={token} token={token} /> : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <CreateReferral />
            <aside aria-labelledby="demo-walkthrough" className="rounded-[1.5rem] border border-[#d9e4db] bg-[#edf3ec] p-5 sm:p-7">
              <h2 id="demo-walkthrough" className="text-lg font-semibold tracking-tight">{t("How the demo works")}</h2>
              <ol className="mt-5 space-y-5">
                {walkthrough.map(({ icon: Icon, title, detail }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#d5e2d7] bg-white text-[#205747]">
                      <Icon aria-hidden="true" className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold">{t(title)}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#49635a]">{t(detail)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
