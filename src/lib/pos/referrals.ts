import { randomUUID } from "node:crypto";
import { evaluateScenario, type Outcome, type Scenario } from "./scenario";
import { demoRules, milestones, type Milestone, type Partner, type Region, type Rules, type StaffRole } from "./workflow";
import { store } from "./storage";

type InvitationRole = Partner | "borrower";
type TimelineEvent = { event: string; at: string; channels: string[] };
type Message = { from: "lender" | "borrower"; text: string; at: string };
export type Referral = {
  reference: string;
  createdBy: Partner;
  region: Region;
  status: "invited" | Outcome;
  submission?: { scenario: Scenario; submittedAt: string };
  milestone?: Milestone;
  timeline: TimelineEvent[];
  messages: Message[];
  shareWithRealtor: boolean;
  accounts?: Record<string, string>;
};
type Invitation = { reference: string; role: InvitationRole; token: string };
type Staff = { role: StaffRole; region: Region };
type Account = { id: string; token: string; alias: string; role: Partner; region: Region };

function recordEvent(referral: Referral, event: string, channels: string[]) {
  referral.timeline.push({ event, at: new Date().toISOString(), channels });
}

function invitation(reference: string, role: InvitationRole) {
  const token = randomUUID();
  store.put("invitations", token, { reference, role, token } satisfies Invitation);
  return token;
}

export function createReferral(createdBy: Partner, linkBuilder: boolean, region: Region = "East", origin?: Account, builder?: Account) {
  return store.transaction(() => {
    const reference = randomUUID();
    const referral: Referral = { reference, createdBy, region, status: "invited", timeline: [], messages: [], shareWithRealtor: false };
    if (origin) referral.accounts = { [origin.id]: createdBy };
    if (builder) referral.accounts = { ...referral.accounts, [builder.id]: "builder" };
    recordEvent(referral, "invited", ["Cube CRM"]);
    store.put("referrals", reference, referral);

    const borrowerToken = invitation(reference, "borrower");
    const partnerToken = invitation(reference, createdBy);
    const builderToken = createdBy === "realtor" && linkBuilder ? invitation(reference, "builder") : null;
    return { reference, borrowerToken, partnerToken, builderToken };
  });
}

export function getInvitation(token: string) {
  const link = store.get<Invitation>("invitations", token);
  if (!link) return;
  const referral = store.get<Referral>("referrals", link.reference);
  if (referral) return { referral, role: link.role };
}

function canSeeConversation(referral: Referral, role: InvitationRole) {
  return role === "borrower" || role === "realtor" && referral.shareWithRealtor;
}

export function referralView({ referral, role }: NonNullable<ReturnType<typeof getInvitation>>) {
  return {
    reference: referral.reference,
    createdBy: referral.createdBy,
    status: referral.status,
    role,
    milestone: referral.milestone,
    timeline: referral.timeline.map(({ event, at }) => ({ event, at })),
    submission: role === "borrower" ? referral.submission : undefined,
    shareWithRealtor: role === "borrower" ? referral.shareWithRealtor : undefined,
    messages: canSeeConversation(referral, role) ? referral.messages : undefined,
  };
}

export function submitScenario(reference: string, scenario: Scenario) {
  return store.transaction(() => {
    const referral = store.get<Referral>("referrals", reference);
    if (!referral || referral.status !== "invited") return;
    referral.status = evaluateScenario(scenario, productRules());
    if (referral.status === "blend-handoff") {
      recordEvent(referral, referral.status, ["Blend", "Encompass"]);
    } else {
      const { product, purpose, creditReview, price, downPayment, closingCosts, monthlyRent, monthlyExpenses, fundsConfirmed } = scenario;
      referral.submission = {
        scenario: { product, purpose, creditReview, price, downPayment, closingCosts, monthlyRent, monthlyExpenses, fundsConfirmed },
        submittedAt: new Date().toISOString(),
      };
      recordEvent(referral, referral.status, ["Cube CRM", "Builder platform", "Email"]);
    }
    store.put("referrals", reference, referral);
    return referral;
  });
}

export function linkPartner(reference: string, role: Partner) {
  return store.transaction(() => {
    const existing = store.all<Invitation>("invitations").find((item) => item.reference === reference && item.role === role);
    if (existing) return existing.token;
    const referral = store.get<Referral>("referrals", reference)!;
    const token = invitation(reference, role);
    recordEvent(referral, `linked-${role}`, ["Cube CRM", "Builder platform"]);
    store.put("referrals", reference, referral);
    return token;
  });
}

export function updateCommunication(reference: string, update: { share: boolean } | { from: Message["from"]; text: string }) {
  return store.transaction(() => {
    const referral = store.get<Referral>("referrals", reference)!;
    if ("share" in update) referral.shareWithRealtor = update.share;
    else referral.messages.push({ ...update, at: new Date().toISOString() });
    store.put("referrals", reference, referral);
    return referral;
  });
}

export function startStaffPreview(role: StaffRole, region: Region) {
  const token = randomUUID();
  store.put("staff", token, { role, region } satisfies Staff);
  return token;
}

export function getStaff(token: string) {
  return store.get<Staff>("staff", token);
}

function visibleTo(staff: Staff, region: Region) {
  return staff.role === "administrator" || staff.region === region;
}

export function productRules() {
  return store.get<Rules>("settings", "signature-bpl") ?? demoRules;
}

export function saveProductRules(rules: Rules) {
  store.put("settings", "signature-bpl", rules);
}

export function createAccount(staff: Staff, role: Partner, alias: string, region: Region) {
  if (staff.role === "loan-officer" || !visibleTo(staff, region)) return;
  const account = { id: randomUUID(), token: randomUUID(), role, alias, region } satisfies Account;
  store.put("accounts", account.token, account);
  return account;
}

export function workspace(staff: Staff) {
  return {
    ...staff,
    rules: productRules(),
    accounts: staff.role === "loan-officer" ? [] : store.all<Account>("accounts").filter((account) => visibleTo(staff, account.region)),
    referrals: store.all<Referral>("referrals").filter((referral) => visibleTo(staff, referral.region)).map(
      ({ reference, region, createdBy, status, milestone, timeline, messages }) =>
        ({ reference, region, createdBy, status, milestone, timeline, messages: staff.role === "regional-manager" ? undefined : messages }),
    ),
  };
}

export function getAccount(token: string) {
  return store.get<Account>("accounts", token);
}

export function partnerWorkspace(account: Account) {
  const invitations = store.all<Invitation>("invitations");
  return {
    alias: account.alias,
    role: account.role,
    region: account.region,
    builders: account.role === "realtor" ? store.all<Account>("accounts")
      .filter((builder) => builder.role === "builder" && builder.region === account.region)
      .map(({ id, alias }) => ({ id, alias })) : [],
    referrals: store.all<Referral>("referrals")
      .filter((referral) => referral.accounts?.[account.id] === account.role)
      .map(({ reference, status, milestone, createdBy }) => ({
        reference, status, milestone,
        token: invitations.find((link) => link.reference === reference && link.role === account.role)?.token,
        borrowerToken: createdBy === account.role
          ? invitations.find((link) => link.reference === reference && link.role === "borrower")?.token
          : undefined,
      })),
  };
}

export function findRegionalBuilder(account: Account, id: string) {
  if (account.role !== "realtor") return;
  return store.all<Account>("accounts").find((builder) => builder.id === id && builder.role === "builder" && builder.region === account.region);
}

export function staffReferral(staff: Staff, reference: string) {
  const referral = store.get<Referral>("referrals", reference);
  return referral && visibleTo(staff, referral.region) ? referral : undefined;
}

export function advanceMilestone(reference: string, requested: Milestone) {
  return store.transaction(() => {
    const referral = store.get<Referral>("referrals", reference);
    if (referral?.status !== "sample-letter") return;
    const index = referral.milestone ? milestones.indexOf(referral.milestone) + 1 : 0;
    if (milestones[index] !== requested) return;
    referral.milestone = requested;
    recordEvent(referral, requested, ["Encompass", "Cube CRM", "WhatsApp", "Email", "Builder platform", ...(requested === "closed" ? ["Servicing"] : [])]);
    store.put("referrals", reference, referral);
    return referral;
  });
}
