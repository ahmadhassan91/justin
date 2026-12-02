import { defaultProduct, demoRules, type Rules } from "./workflow";

export type Scenario = {
  product?: "signature-bpl" | "other";
  purpose: "investment" | "primary";
  creditReview: boolean;
  price: number;
  downPayment: number;
  closingCosts: number;
  monthlyRent: number;
  monthlyExpenses: number;
  fundsConfirmed: boolean;
};

export type Outcome = "sample-letter" | "blend-handoff" | "review";
export type ReferralStatus = "invited" | Outcome;

export const sampleScenario: Scenario = {
  product: defaultProduct,
  purpose: "investment",
  creditReview: false,
  price: 350000,
  downPayment: 105000,
  closingCosts: 12000,
  monthlyRent: 3200,
  monthlyExpenses: 2600,
  fundsConfirmed: false,
};

export function validateScenario(input: unknown): input is Scenario {
  if (!input || typeof input !== "object") return false;
  const data = input as Partial<Scenario>;
  if (data.product !== undefined && data.product !== "signature-bpl" && data.product !== "other") return false;
  if (data.purpose !== "investment" && data.purpose !== "primary") return false;
  if (typeof data.creditReview !== "boolean" || typeof data.fundsConfirmed !== "boolean") return false;

  const { price, downPayment, closingCosts, monthlyRent, monthlyExpenses } = data;
  return typeof price === "number" && price > 0 && typeof downPayment === "number" && downPayment < price
    && [price, downPayment, closingCosts, monthlyRent, monthlyExpenses].every(
      (amount) => typeof amount === "number" && Number.isFinite(amount) && amount >= 0 && amount <= 100000000,
    );
}

// Illustrative demo rule. Production eligibility requires the approved Signature Expanded criteria.
export function needsStandardHandoff(scenario: Scenario) {
  return scenario.product === "other" || scenario.purpose === "primary" || scenario.creditReview;
}

export function evaluateScenario(scenario: Scenario, rules: Rules = demoRules): Outcome {
  if (needsStandardHandoff(scenario)) return "blend-handoff";
  const rentRequired = scenario.monthlyExpenses * rules.minimumRentCoverage;
  const downPaymentRequired = scenario.price * rules.minimumDownPaymentPercent / 100;
  if (!scenario.fundsConfirmed || scenario.monthlyRent <= rentRequired || scenario.downPayment < downPaymentRequired) return "review";
  return "sample-letter";
}

export const formatUsd = (amount: number, locale = "en-US") =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(amount);
