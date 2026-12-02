import { type NextRequest } from "next/server";
import { sampleLetter } from "@/lib/pos/letter";
import {
  advanceMilestone, createAccount, createReferral, findRegionalBuilder, getAccount, getInvitation, getStaff, linkPartner, partnerWorkspace, referralView,
  saveProductRules, staffReferral, startStaffPreview, submitScenario, updateCommunication, workspace,
} from "@/lib/pos/referrals";
import { withPosStorage } from "@/lib/pos/storage";
import { validateScenario } from "@/lib/pos/scenario";
import { milestones, partnerRoles, regions, staffRoles } from "@/lib/pos/workflow";

export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const result = (data: object, status = 200) => Response.json(data, { status, headers });
const unavailable = () => result({ error: "This demo link is unavailable." }, 404);
const invalid = (error = "Invalid demo request.") => result({ error }, 400);
const conflict = (error: string) => result({ error }, 409);
const contains = <T extends string>(values: readonly T[], candidate: unknown): candidate is T =>
  typeof candidate === "string" && values.some((value) => value === candidate);
const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const validText = (value: unknown, max: number): value is string =>
  typeof value === "string" && Boolean(value.trim()) && value.trim().length <= max;

function httpsLink(value: string | undefined) {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {
    return;
  }
}

function view(invitation: NonNullable<ReturnType<typeof getInvitation>>) {
  const base = referralView(invitation);
  return {
    ...base,
    blendUrl: base.role === "borrower" && base.status === "blend-handoff" ? httpsLink(process.env.MORTGAGE_POS_BLEND_URL) : undefined,
    servicingUrl: base.role === "borrower" && base.milestone === "closed" ? httpsLink(process.env.MORTGAGE_POS_SERVICING_URL) : undefined,
  };
}

async function withStorage(method: "read" | "write", action: () => Response) {
  try {
    return await withPosStorage(method, action);
  } catch (error) {
    console.error("POS storage request failed", error instanceof Error ? error.name : "Unknown error");
    return result({ error: "The POS demo storage is temporarily unavailable." }, 503);
  }
}

export function GET(request: NextRequest) {
  return withStorage("read", () => readReferral(request));
}

function readReferral(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const token = params.get("token") ?? "";
  if (params.get("view") === "workspace") {
    const staff = getStaff(token);
    return staff ? result(workspace(staff)) : unavailable();
  }

  if (params.get("view") === "partner") {
    const account = getAccount(token);
    return account ? result(partnerWorkspace(account)) : unavailable();
  }

  const invitation = getInvitation(token);
  if (!invitation) return unavailable();
  if (params.get("document") === "letter") {
    const { status, reference, submission } = invitation.referral;
    if (status !== "sample-letter" || !submission) return unavailable();
    return new Response(sampleLetter(reference, submission, params.get("lang")), {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="sample-pre-approval.pdf"',
      },
    });
  }
  return result(view(invitation));
}

export async function POST(request: NextRequest) {
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object") return invalid();
  return withStorage("write", () => updateReferral(input as Record<string, unknown>));
}

function updateReferral(body: Record<string, unknown>) {

  if (body.action === "create") {
    if (!contains(partnerRoles, body.createdBy) || typeof body.linkBuilder !== "boolean") return invalid("Choose a demo partner role.");
    const region = body.region ?? "East";
    if (!contains(regions, region)) return invalid("Choose a demo region.");
    return result(createReferral(body.createdBy, body.linkBuilder, region), 201);
  }
  if (body.action === "start-staff") {
    if (!contains(staffRoles, body.role) || !contains(regions, body.region)) return invalid("Choose a demo role and region.");
    return result({ token: startStaffPreview(body.role, body.region) }, 201);
  }
  if (typeof body.token !== "string") return unavailable();

  if (body.action === "account-referral") {
    const account = getAccount(body.token);
    if (!account) return unavailable();
    const builder = typeof body.builderId === "string" && body.builderId ? findRegionalBuilder(account, body.builderId) : undefined;
    if (body.builderId && !builder) return unavailable();
    const links = createReferral(account.role, Boolean(builder), account.region, account, builder);
    return result({ ...links, workspace: partnerWorkspace(account) }, 201);
  }

  if (body.action === "submit" || body.action === "link-partner" || body.action === "share-conversation" || body.action === "borrower-message") {
    const invitation = getInvitation(body.token);
    if (invitation?.role !== "borrower") return unavailable();
    const { referral } = invitation;
    switch (body.action) {
      case "submit": {
        if (!validateScenario(body.scenario)) return invalid("Check the property and loan amounts.");
        const submitted = submitScenario(referral.reference, body.scenario);
        return submitted ? result(view({ referral: submitted, role: "borrower" })) : conflict("This scenario has already been submitted.");
      }
      case "link-partner":
        return contains(partnerRoles, body.role) ? result({ token: linkPartner(referral.reference, body.role) }) : invalid();
      case "share-conversation":
        return typeof body.share === "boolean"
          ? result(view({ referral: updateCommunication(referral.reference, { share: body.share }), role: "borrower" }))
          : invalid();
      case "borrower-message":
        return validText(body.text, 500)
          ? result(view({ referral: updateCommunication(referral.reference, { from: "borrower", text: body.text.trim() }), role: "borrower" }))
          : invalid("Enter a demo message of up to 500 characters.");
    }
  }

  const staff = getStaff(body.token);
  if (!staff) return unavailable();
  if (body.action === "add-account") {
    if (!contains(partnerRoles, body.role) || !contains(regions, body.region) || !validText(body.alias, 80)) return invalid();
    const account = createAccount(staff, body.role, body.alias.trim(), body.region);
    return account ? result(workspace(staff), 201) : unavailable();
  }
  if (body.action === "save-rules") {
    if (staff.role !== "administrator") return unavailable();
    if (!inRange(body.minimumRentCoverage, 1, 5) || !inRange(body.minimumDownPaymentPercent, 0, 99)) {
      return invalid("Use a rent coverage multiplier from 1 to 5 and a down payment from 0% to 99%.");
    }
    saveProductRules({ minimumRentCoverage: body.minimumRentCoverage, minimumDownPaymentPercent: body.minimumDownPaymentPercent });
    return result(workspace(staff));
  }
  if (typeof body.reference !== "string" || staff.role === "regional-manager" || !staffReferral(staff, body.reference)) return unavailable();
  if (body.action === "milestone") {
    if (!contains(milestones, body.milestone)) return invalid();
    return advanceMilestone(body.reference, body.milestone)
      ? result(workspace(staff))
      : conflict("Only the next milestone is available for the sample pre-approved referral.");
  }
  if (body.action === "lender-message") {
    if (!validText(body.text, 500)) return invalid("Enter a demo message of up to 500 characters.");
    updateCommunication(body.reference, { from: "lender", text: body.text.trim() });
    return result(workspace(staff));
  }
  return invalid();
}
