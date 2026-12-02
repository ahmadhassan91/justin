export const regions = ["East", "West"] as const;
export type Region = typeof regions[number];
export const partnerRoles = ["realtor", "builder"] as const;
export type Partner = typeof partnerRoles[number];
export const staffRoles = ["loan-officer", "regional-manager", "administrator"] as const;
export type StaffRole = typeof staffRoles[number];
export const milestones = ["contract-ready", "under-contract", "processing", "closed"] as const;
export type Milestone = typeof milestones[number];

export const connectors = [
  { name: "Blend", event: "Standard application and credit authorization", mode: "Optional link" },
  { name: "Encompass", event: "Loan application and milestone sync", mode: "Simulated" },
  { name: "Cube CRM", event: "Referral and contract activity", mode: "Simulated" },
  { name: "WhatsApp", event: "Borrower messages and milestone notifications", mode: "Simulated" },
  { name: "Email", event: "Borrower milestone notifications", mode: "Simulated" },
  { name: "Builder platform", event: "Partner-visible status and contract milestones", mode: "Simulated" },
  { name: "Servicing", event: "Post-closing payment setup", mode: "Optional link" },
] as const;

export type Rules = { minimumRentCoverage: number; minimumDownPaymentPercent: number };
export const demoRules: Rules = { minimumRentCoverage: 1, minimumDownPaymentPercent: 0 };
export const defaultProduct = "signature-bpl";
export const products = [
  { id: defaultProduct, label: "Signature Expanded · Foreign national BPL" },
  { id: "other", label: "Other loan product · Standard application" },
] as const;
