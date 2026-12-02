"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { posRequest } from "@/lib/pos/client";
import { eventLabels } from "@/lib/pos/language";
import { type Partner, type Region } from "@/lib/pos/workflow";

type PartnerWorkspace = {
  alias: string;
  role: Partner;
  region: Region;
  builders: { id: string; alias: string }[];
  referrals: { reference: string; status: string; milestone?: string; token: string; borrowerToken?: string }[];
};
const panel = "space-y-4 rounded-2xl border border-[#dce6df] bg-white p-5 sm:p-7";

function Workspace({ token }: { token: string }) {
  const [view, setView] = useState<PartnerWorkspace>();
  const [borrowerToken, setBorrowerToken] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/pos?view=partner&token=${encodeURIComponent(token)}`;

  useEffect(() => {
    const controller = new AbortController();
    posRequest<PartnerWorkspace>(url, undefined, controller.signal).then(setView).catch((cause: Error) => {
      if (!controller.signal.aborted) setError(cause.message);
    });
    return () => controller.abort();
  }, [url]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const builderId = new FormData(event.currentTarget).get("builder");
    setPending(true);
    setError("");
    try {
      const response = await posRequest<{ workspace: PartnerWorkspace; borrowerToken: string }>("/api/pos", { action: "account-referral", token, builderId });
      setView(response.workspace);
      setBorrowerToken(response.borrowerToken);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  async function refresh() {
    setPending(true);
    setError("");
    try {
      setView(await posRequest<PartnerWorkspace>(url));
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending(false);
    }
  }

  if (!view) return <p role={error ? "alert" : "status"}>{error || "Loading partner workspace…"}</p>;

  return <div className="space-y-5">
    <section className={panel}>
      <h2 className="text-2xl font-semibold">{view.alias}</h2>
      <p className="text-sm capitalize text-[#49635a]">{view.role} · {view.region} region</p>
      <form onSubmit={create} className="space-y-4">
        {view.role === "realtor" && <label className="block text-sm font-medium">Link a regional builder
          <select name="builder" className="mt-2 block min-h-11 w-full rounded-lg border border-[#c5d5ce] p-2">
            <option value="">No linked builder</option>
            {view.builders.map((builder) => <option key={builder.id} value={builder.id}>{builder.alias}</option>)}
          </select>
        </label>}
        <button className="min-h-11 rounded-full bg-[#123d35] px-4 text-sm font-semibold text-white disabled:opacity-50" disabled={pending}>Create account referral</button>
      </form>
      {borrowerToken && <p role="status" className="text-sm">
        Referral created. <Link className="font-semibold text-[#205747] underline" href={`/pos?token=${encodeURIComponent(borrowerToken)}`}>Open borrower invitation</Link>
      </p>}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Account referrals</h2>
        <button className="rounded-full border border-[#c5d5ce] px-4 py-2 text-sm font-semibold" type="button" onClick={refresh} disabled={pending}>Refresh status</button>
      </div>
      {!view.referrals.length && <p className="text-sm text-[#49635a]">New and linked referrals will appear here.</p>}
      <ul className="divide-y divide-[#dce6df]">
        {view.referrals.map((referral) => <li key={referral.reference} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <span><strong>{eventLabels[referral.milestone ?? referral.status]}</strong><br /><small className="break-all text-[#49635a]">{referral.reference}</small></span>
          <div className="flex flex-wrap gap-3">
            {referral.borrowerToken && <Link className="font-semibold text-[#205747] underline" href={`/pos?token=${encodeURIComponent(referral.borrowerToken)}`}>Borrower invitation</Link>}
            <Link className="font-semibold text-[#205747] underline" href={`/pos?token=${encodeURIComponent(referral.token)}`}>Open referral status</Link>
          </div>
        </li>)}
      </ul>
    </section>
  </div>;
}

export default function PartnerPage() {
  const token = useSearchParams().get("token");
  return <main className="min-h-screen bg-[#f5f6f0] px-5 py-6 text-[#142e28] sm:p-8">
    <div className="mx-auto max-w-4xl space-y-6">
      <Link className="text-sm font-semibold text-[#205747]" href="/pos">← Mortgage POS</Link>
      <header className="mortgage-hero rounded-[1.5rem] p-7 text-white sm:p-9"><h1 className="font-serif text-4xl">Partner workspace</h1></header>
      {token ? <Workspace key={token} token={token} /> : <p>Open a demo partner workspace from the regional account roster.</p>}
    </div>
  </main>;
}
