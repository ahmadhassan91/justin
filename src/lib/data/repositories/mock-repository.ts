import {
  UserRole,
  DashboardData,
  MortgageFile,
  MortgageFileDetail,
  FileFilters,
  MortgageStage,
  Borrower,
  DocumentRecord,
  Task,
  TaskStatus,
  TaskPriority,
  AIAlert,
  AIAlertType,
  ComplianceCheck,
  ComplianceCheckStatus,
  FileEvent
} from "@/types/domain";
import { MortgageRepository, CreateTaskInput, AlertFilters, ComplianceQueueItem } from "../repository";

// Seed data interfaces
interface MockDatabase {
  files: MortgageFile[];
  borrowers: Borrower[];
  documents: DocumentRecord[];
  tasks: Task[];
  communications: CommunicationSeed[];
  events: FileEvent[];
  alerts: AIAlert[];
  complianceChecks: ComplianceCheck[];
}

interface CommunicationSeed {
  id: string;
  fileId: string;
  type: "email" | "phone" | "sms" | "internal-note";
  direction: "inbound" | "outbound" | "internal";
  participant: string;
  subject?: string;
  summary: string;
  outcome?: string;
  occurredAt: string;
}

// Global variable in Node to persist mock data across requests during development server lifetime
declare global {
  var __mockDb: MockDatabase | undefined;
}

const INITIAL_BORROWERS: Borrower[] = [
  { id: "B-1028", name: "Maria Rodriguez", email: "maria.r@synthetic-email.com", phone: "(512) 555-0143", preferredContactMethod: "email", timezone: "America/Chicago" },
  { id: "B-1041", name: "David Chen", email: "d.chen@synthetic-email.com", phone: "(206) 555-0188", preferredContactMethod: "phone", timezone: "America/Los_Angeles" },
  { id: "B-1055", name: "Aisha Khan", email: "aisha.k@synthetic-email.com", phone: "(214) 555-0199", preferredContactMethod: "email", timezone: "America/Chicago" },
  { id: "B-1060", name: "Olivia Martin", email: "olivia.m@synthetic-email.com", phone: "(602) 555-0112", preferredContactMethod: "sms", timezone: "America/Phoenix" },
  { id: "B-1063", name: "Marcus Johnson", email: "m.johnson@synthetic-email.com", phone: "(813) 555-0177", preferredContactMethod: "phone", timezone: "America/New_York" },
  { id: "B-1068", name: "Sophia Bennett", email: "sophia.b@synthetic-email.com", phone: "(303) 555-0211", preferredContactMethod: "email", timezone: "America/Denver" },
  { id: "B-1072", name: "Noah Williams", email: "noah.w@synthetic-email.com", phone: "(704) 555-0222", preferredContactMethod: "email", timezone: "America/New_York" },
  { id: "B-1075", name: "Emily Thompson", email: "emily.t@synthetic-email.com", phone: "(615) 555-0233", preferredContactMethod: "sms", timezone: "America/Chicago" },
  { id: "B-1078", name: "Liam Anderson", email: "liam.a@synthetic-email.com", phone: "(619) 555-0244", preferredContactMethod: "phone", timezone: "America/Los_Angeles" },
  { id: "B-1081", name: "Isabella Garcia", email: "isabella.g@synthetic-email.com", phone: "(407) 555-0255", preferredContactMethod: "email", timezone: "America/New_York" },
  { id: "B-1084", name: "James Wilson", email: "james.w@synthetic-email.com", phone: "(919) 555-0266", preferredContactMethod: "phone", timezone: "America/New_York" },
  { id: "B-1087", name: "Mia Davis", email: "mia.d@synthetic-email.com", phone: "(404) 555-0277", preferredContactMethod: "email", timezone: "America/New_York" },
  { id: "B-1090", name: "Benjamin Clark", email: "ben.c@synthetic-email.com", phone: "(503) 555-0288", preferredContactMethod: "email", timezone: "America/Los_Angeles" },
  { id: "B-1092", name: "Amelia Moore", email: "amelia.m@synthetic-email.com", phone: "(312) 555-0299", preferredContactMethod: "email", timezone: "America/Chicago" },
  { id: "B-1095", name: "Lucas Taylor", email: "lucas.t@synthetic-email.com", phone: "(210) 555-0311", preferredContactMethod: "phone", timezone: "America/Chicago" },
  { id: "B-1098", name: "Harper Lewis", email: "harper.l@synthetic-email.com", phone: "(617) 555-0322", preferredContactMethod: "email", timezone: "America/New_York" },
];

const INITIAL_FILES: MortgageFile[] = [
  {
    id: "JMB-1028",
    borrowerId: "B-1028",
    borrowerName: "Maria Rodriguez",
    stage: "documents-pending",
    health: "stagnant",
    loanType: "Conventional",
    loanAmount: 450000,
    estimatedPropertyValue: 560000,
    propertyCity: "Austin",
    propertyState: "TX",
    ownerId: "LO-1",
    ownerName: "Ethan Brooks",
    processorId: "PR-1",
    processorName: "Nina Patel",
    underwriterId: "UW-1",
    underwriterName: "Jordan Lee",
    daysInStage: 6,
    completenessPercent: 83,
    targetCloseDate: new Date(Date.now() + 24 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Escalated borrower follow-up",
    primaryBlocker: "Bank statements missing",
    openTaskCount: 2,
    overdueTaskCount: 1,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1041",
    borrowerId: "B-1041",
    borrowerName: "David Chen",
    stage: "underwriting",
    health: "needs-attention",
    loanType: "Jumbo",
    loanAmount: 925000,
    estimatedPropertyValue: 1200000,
    propertyCity: "Seattle",
    propertyState: "WA",
    ownerId: "LO-2",
    ownerName: "Sarah Miller",
    processorId: "PR-1",
    processorName: "Nina Patel",
    underwriterId: "UW-1",
    underwriterName: "Jordan Lee",
    daysInStage: 3,
    completenessPercent: 95,
    targetCloseDate: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Review income discrepancy",
    primaryBlocker: "Income document mismatch",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 2,
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1055",
    borrowerId: "B-1055",
    borrowerName: "Aisha Khan",
    stage: "approved",
    health: "on-track",
    loanType: "Conventional",
    loanAmount: 610000,
    estimatedPropertyValue: 780000,
    propertyCity: "Dallas",
    propertyState: "TX",
    ownerId: "LO-1",
    ownerName: "Ethan Brooks",
    processorId: "PR-2",
    processorName: "Marcus Vance",
    underwriterId: "UW-2",
    underwriterName: "Clara Soto",
    daysInStage: 1,
    completenessPercent: 100,
    targetCloseDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Prepare closing handoff",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1060",
    borrowerId: "B-1060",
    borrowerName: "Olivia Martin",
    stage: "processing",
    health: "at-risk",
    loanType: "FHA",
    loanAmount: 320000,
    estimatedPropertyValue: 335000,
    propertyCity: "Phoenix",
    propertyState: "AZ",
    ownerId: "LO-3",
    ownerName: "Robert Green",
    processorId: "PR-1",
    processorName: "Nina Patel",
    underwriterId: "UW-1",
    underwriterName: "Jordan Lee",
    daysInStage: 7,
    completenessPercent: 78,
    targetCloseDate: new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Complete internal handoff",
    primaryBlocker: "Internal handoff overdue",
    openTaskCount: 2,
    overdueTaskCount: 1,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1063",
    borrowerId: "B-1063",
    borrowerName: "Marcus Johnson",
    stage: "conditions",
    health: "needs-attention",
    loanType: "VA",
    loanAmount: 525000,
    estimatedPropertyValue: 540000,
    propertyCity: "Tampa",
    propertyState: "FL",
    ownerId: "LO-1",
    ownerName: "Ethan Brooks",
    processorId: "PR-2",
    processorName: "Marcus Vance",
    underwriterId: "UW-2",
    underwriterName: "Clara Soto",
    daysInStage: 4,
    completenessPercent: 90,
    targetCloseDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Review newly received documents",
    openTaskCount: 3,
    overdueTaskCount: 0,
    openConditionCount: 3,
    createdAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1068",
    borrowerId: "B-1068",
    borrowerName: "Sophia Bennett",
    stage: "application-started",
    health: "on-track",
    loanType: "Conventional",
    loanAmount: 385000,
    estimatedPropertyValue: 490000,
    propertyCity: "Denver",
    propertyState: "CO",
    ownerId: "LO-2",
    ownerName: "Sarah Miller",
    daysInStage: 2,
    completenessPercent: 40,
    targetCloseDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Complete application sections",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1072",
    borrowerId: "B-1072",
    borrowerName: "Noah Williams",
    stage: "documents-pending",
    health: "at-risk",
    loanType: "Conventional",
    loanAmount: 470000,
    estimatedPropertyValue: 590000,
    propertyCity: "Charlotte",
    propertyState: "NC",
    ownerId: "LO-3",
    ownerName: "Robert Green",
    daysInStage: 5,
    completenessPercent: 70,
    targetCloseDate: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Collect proof of income",
    primaryBlocker: "Proof of income missing",
    openTaskCount: 1,
    overdueTaskCount: 1,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1075",
    borrowerId: "B-1075",
    borrowerName: "Emily Thompson",
    stage: "underwriting",
    health: "on-track",
    loanType: "Conventional",
    loanAmount: 550000,
    estimatedPropertyValue: 690000,
    propertyCity: "Nashville",
    propertyState: "TN",
    ownerId: "LO-2",
    ownerName: "Sarah Miller",
    processorId: "PR-2",
    processorName: "Marcus Vance",
    underwriterId: "UW-2",
    underwriterName: "Clara Soto",
    daysInStage: 2,
    completenessPercent: 98,
    targetCloseDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Complete human review",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1078",
    borrowerId: "B-1078",
    borrowerName: "Liam Anderson",
    stage: "closing",
    health: "needs-attention",
    loanType: "Jumbo",
    loanAmount: 1150000,
    estimatedPropertyValue: 1500000,
    propertyCity: "San Diego",
    propertyState: "CA",
    ownerId: "LO-1",
    ownerName: "Ethan Brooks",
    processorId: "PR-1",
    processorName: "Nina Patel",
    underwriterId: "UW-1",
    underwriterName: "Jordan Lee",
    daysInStage: 4,
    completenessPercent: 96,
    targetCloseDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Coordinate closing documents",
    primaryBlocker: "Title insurance delay",
    openTaskCount: 2,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1081",
    borrowerId: "B-1081",
    borrowerName: "Isabella Garcia",
    stage: "processing",
    health: "on-track",
    loanType: "FHA",
    loanAmount: 295000,
    estimatedPropertyValue: 310000,
    propertyCity: "Orlando",
    propertyState: "FL",
    ownerId: "LO-3",
    ownerName: "Robert Green",
    processorId: "PR-1",
    processorName: "Nina Patel",
    daysInStage: 3,
    completenessPercent: 92,
    targetCloseDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Submit to underwriting",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1084",
    borrowerId: "B-1084",
    borrowerName: "James Wilson",
    stage: "contacted",
    health: "on-track",
    loanType: "Conventional",
    loanAmount: 410000,
    estimatedPropertyValue: 500000,
    propertyCity: "Raleigh",
    propertyState: "NC",
    ownerId: "LO-2",
    ownerName: "Sarah Miller",
    daysInStage: 1,
    completenessPercent: 15,
    targetCloseDate: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Schedule discovery call",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1087",
    borrowerId: "B-1087",
    borrowerName: "Mia Davis",
    stage: "documents-pending",
    health: "needs-attention",
    loanType: "Conventional",
    loanAmount: 365000,
    estimatedPropertyValue: 460000,
    propertyCity: "Atlanta",
    propertyState: "GA",
    ownerId: "LO-3",
    ownerName: "Robert Green",
    daysInStage: 4,
    completenessPercent: 75,
    targetCloseDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Collect disclosure acknowledgment",
    primaryBlocker: "Disclosure acknowledgment missing",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1090",
    borrowerId: "B-1090",
    borrowerName: "Benjamin Clark",
    stage: "conditions",
    health: "on-track",
    loanType: "Conventional",
    loanAmount: 680000,
    estimatedPropertyValue: 850000,
    propertyCity: "Portland",
    propertyState: "OR",
    ownerId: "LO-1",
    ownerName: "Ethan Brooks",
    processorId: "PR-2",
    processorName: "Marcus Vance",
    underwriterId: "UW-2",
    underwriterName: "Clara Soto",
    daysInStage: 2,
    completenessPercent: 95,
    targetCloseDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Review final condition",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 1,
    createdAt: new Date(Date.now() - 32 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1092",
    borrowerId: "B-1092",
    borrowerName: "Amelia Moore",
    stage: "new-lead",
    health: "on-track",
    loanType: "Conventional",
    loanAmount: 500000,
    estimatedPropertyValue: 625000,
    propertyCity: "Chicago",
    propertyState: "IL",
    ownerId: "LO-2",
    ownerName: "Sarah Miller",
    daysInStage: 1,
    completenessPercent: 5,
    targetCloseDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now()).toISOString(),
    nextAction: "Perform initial lead review",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now()).toISOString(),
    updatedAt: new Date(Date.now()).toISOString(),
  },
  {
    id: "JMB-1095",
    borrowerId: "B-1095",
    borrowerName: "Lucas Taylor",
    stage: "approved",
    health: "on-track",
    loanType: "VA",
    loanAmount: 430000,
    estimatedPropertyValue: 445000,
    propertyCity: "San Antonio",
    propertyState: "TX",
    ownerId: "LO-1",
    ownerName: "Ethan Brooks",
    processorId: "PR-2",
    processorName: "Marcus Vance",
    underwriterId: "UW-2",
    underwriterName: "Clara Soto",
    daysInStage: 2,
    completenessPercent: 100,
    targetCloseDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Send approval package",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 26 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "JMB-1098",
    borrowerId: "B-1098",
    borrowerName: "Harper Lewis",
    stage: "closing",
    health: "on-track",
    loanType: "Conventional",
    loanAmount: 575000,
    estimatedPropertyValue: 720000,
    propertyCity: "Boston",
    propertyState: "MA",
    ownerId: "LO-2",
    ownerName: "Sarah Miller",
    processorId: "PR-1",
    processorName: "Nina Patel",
    underwriterId: "UW-1",
    underwriterName: "Jordan Lee",
    daysInStage: 2,
    completenessPercent: 100,
    targetCloseDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    lastMeaningfulActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    nextAction: "Schedule signing appointment",
    openTaskCount: 1,
    overdueTaskCount: 0,
    openConditionCount: 0,
    createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const INITIAL_DOCUMENTS: DocumentRecord[] = [
  // JMB-1028
  { id: "D-1028-1", fileId: "JMB-1028", category: "identity", name: "Government ID", status: "received", receivedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(), source: "Borrower Portal" },
  { id: "D-1028-2", fileId: "JMB-1028", category: "income", name: "Pay Stubs (Last 30 Days)", status: "received", receivedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), source: "Borrower Portal" },
  { id: "D-1028-3", fileId: "JMB-1028", category: "income", name: "Employment Verification Letter", status: "received", receivedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), source: "Employer Direct" },
  { id: "D-1028-4", fileId: "JMB-1028", category: "assets", name: "Bank Statements (Last 2 Months)", status: "missing", requestedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "D-1028-5", fileId: "JMB-1028", category: "property", name: "Purchase Contract (Signed)", status: "received", receivedAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(), source: "Agent Upload" },
  { id: "D-1028-6", fileId: "JMB-1028", category: "disclosures", name: "Initial Disclosure Package", status: "received", receivedAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(), source: "DocuSign" },

  // JMB-1041
  { id: "D-1041-1", fileId: "JMB-1041", category: "identity", name: "Driver License", status: "received", receivedAt: new Date(Date.now() - 24 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "D-1041-2", fileId: "JMB-1041", category: "income", name: "W2 Statements (2024-2025)", status: "received", receivedAt: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "D-1041-3", fileId: "JMB-1041", category: "income", name: "Tax Returns (2 Years)", status: "needs-review", receivedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), source: "IRS Transcript Direct" },
  { id: "D-1041-4", fileId: "JMB-1041", category: "assets", name: "Brokerage Account Statements", status: "received", receivedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "D-1041-5", fileId: "JMB-1041", category: "property", name: "Appraisal Report", status: "received", receivedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
];

const INITIAL_TASKS: Task[] = [
  // JMB-1028
  { id: "T-1028-1", fileId: "JMB-1028", title: "Complete phone follow-up with borrower", description: "Call Maria Rodriguez regarding the missing bank statements as previous email reminders did not get a response.", assigneeId: "LO-1", assigneeName: "Ethan Brooks", status: "open", priority: "high", dueAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "T-1028-2", fileId: "JMB-1028", title: "Upload missing bank statements", description: "Provide 2 months of asset statements for all active accounts.", assigneeId: "B-1028", assigneeName: "Maria Rodriguez", status: "overdue", priority: "high", dueAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },

  // JMB-1041
  { id: "T-1041-1", fileId: "JMB-1041", title: "Verify tax return self-employment income", description: "Review tax transcripts uploaded on July 9 and match with recorded application values.", assigneeId: "UW-1", assigneeName: "Jordan Lee", status: "open", priority: "urgent", dueAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(), createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },

  // JMB-1060
  { id: "T-1060-1", fileId: "JMB-1060", title: "Complete processing checklist & handoff", description: "Verify all file metadata and execute transfer to underwriting queue.", assigneeId: "PR-1", assigneeName: "Nina Patel", status: "overdue", priority: "high", dueAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "T-1060-2", fileId: "JMB-1060", title: "Obtain hazard insurance policy", description: "Request hazard insurance binders from borrower.", assigneeId: "PR-1", assigneeName: "Nina Patel", status: "open", priority: "medium", dueAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },

  // Default tasks for other files to avoid empty states
  ...INITIAL_FILES.filter(f => f.id !== "JMB-1028" && f.id !== "JMB-1041" && f.id !== "JMB-1060").map((f, i) => ({
    id: `T-GEN-${f.id}`,
    fileId: f.id,
    title: f.nextAction || "Complete pending verification tasks",
    assigneeId: f.ownerId || "LO-1",
    assigneeName: f.ownerName || "Ethan Brooks",
    status: (i % 5 === 0) ? "overdue" : "open" as TaskStatus,
    priority: (i % 3 === 0) ? "high" : "medium" as TaskPriority,
    dueAt: new Date(Date.now() + (i % 2 === 0 ? 1 : -1) * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: f.createdAt,
  }))
];

const INITIAL_COMMUNICATIONS: CommunicationSeed[] = [
  // JMB-1028
  { id: "C-1028-1", fileId: "JMB-1028", type: "email", direction: "outbound", participant: "Maria Rodriguez", subject: "Your Mortgage Application - Documents Requested", summary: "Initial automated document checklist sent requesting ID, pay stubs, bank statements, and purchase contract.", outcome: "Delivered", occurredAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "C-1028-2", fileId: "JMB-1028", type: "email", direction: "outbound", participant: "Maria Rodriguez", subject: "Reminder: Bank Statements Outstanding for Mortgage Application", summary: "First follow-up email reminder sent regarding the missing asset documentation.", outcome: "Delivered - No Response", occurredAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "C-1028-3", fileId: "JMB-1028", type: "email", direction: "outbound", participant: "Maria Rodriguez", subject: "Urgent Reminder: Documents Needed for Your Austin Purchase", summary: "Second follow-up email warning of processing delays if bank statements are not uploaded.", outcome: "Delivered - No Response", occurredAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "C-1028-4", fileId: "JMB-1028", type: "internal-note", direction: "internal", participant: "Ethan Brooks", summary: "Stagnant flag active. Borrower has not responded to multiple email reminders. Moving to phone follow-up strategy.", occurredAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },

  // JMB-1041
  { id: "C-1041-1", fileId: "JMB-1041", type: "phone", direction: "inbound", participant: "David Chen", summary: "David called to confirm he uploaded the latest IRS tax return documents.", outcome: "Completed", occurredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
];

const INITIAL_EVENTS: FileEvent[] = [
  // JMB-1028
  { id: "E-1028-1", fileId: "JMB-1028", type: "stage-change", title: "Moved to Documents Pending", description: "Application started and initial document request generated.", actor: "System", occurredAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "E-1028-2", fileId: "JMB-1028", type: "document-received", title: "Document Uploaded: Government ID", description: "Government ID received and verified.", actor: "Maria Rodriguez", occurredAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "E-1028-3", fileId: "JMB-1028", type: "document-received", title: "Document Uploaded: Pay Stubs", description: "Asset statements uploaded and cataloged.", actor: "Maria Rodriguez", occurredAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "E-1028-4", fileId: "JMB-1028", type: "alert-created", title: "AI Warning: Stagnation Flag Activated", description: "Application has been in Documents Pending for 5+ days with no activity.", actor: "AI Engine", occurredAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "E-1028-5", fileId: "JMB-1028", type: "task-created", title: "Follow-up Task Assigned", description: "Ethan Brooks assigned to perform phone outreach.", actor: "System", occurredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },

  // JMB-1041
  { id: "E-1041-1", fileId: "JMB-1041", type: "document-received", title: "Document Uploaded: Tax Returns", description: "Two years of federal tax transcripts imported.", actor: "David Chen", occurredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "E-1041-2", fileId: "JMB-1041", type: "alert-created", title: "AI Review Requested: Income Discrepancy", description: "Discrepancy detected between IRS tax transcripts and application income value.", actor: "AI Engine", occurredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
];

const INITIAL_ALERTS: AIAlert[] = [
  {
    id: "A-1028",
    fileId: "JMB-1028",
    type: "stagnation",
    severity: "high",
    title: "Stagnant File Flagged",
    explanation: "This file has spent six days in Documents Pending. Required bank statements have not been received. Two automated follow-up emails have gone unanswered, indicating a risk of cycle-time delay.",
    recommendation: "Conduct an escalated borrower follow-up call. Generate a customized document checklist email reminder.",
    status: "open",
    detectedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "A-1041",
    fileId: "JMB-1041",
    type: "human-review",
    severity: "high",
    title: "Income Discrepancy Review Required",
    explanation: "A newly imported IRS tax transcript lists David Chen's 2025 self-employment net income as $210,000. The application files list estimated annual income as $180,000. Underwriting evaluation is needed.",
    recommendation: "Review the self-employment schedule C document, cross-reference calculation fields, and resolve the discrepancy flag.",
    status: "open",
    detectedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "A-1060",
    fileId: "JMB-1060",
    type: "overdue-handoff",
    severity: "warning",
    title: "Overdue Operational Handoff",
    explanation: "This file completed document checklist requirements on July 8. The processing assignment task is now two days overdue with no external dependencies registered.",
    recommendation: "Ensure processor completes the validation checklist and routes file to Jordan Lee's underwriting review queue.",
    status: "open",
    detectedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  }
];

const INITIAL_COMPLIANCE_CHECKS: ComplianceCheck[] = [
  // JMB-1028
  { id: "CC-1028-1", fileId: "JMB-1028", name: "Identity information present", description: "Verify government-issued photo ID is uploaded, unexpired, and matches application name.", status: "complete", evidence: ["Government ID uploaded: Driver License. Exp: 2028-10-15."], reviewedBy: "Jordan Lee", reviewedAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "CC-1028-2", fileId: "JMB-1028", name: "Required consent captured", description: "Verify borrower electronic signature consent and credit authorization form are signed.", status: "complete", evidence: ["Consent signed digitally via DocuSign on 2026-06-26."], reviewedBy: "System", reviewedAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "CC-1028-3", fileId: "JMB-1028", name: "Required disclosure acknowledgment present", description: "Verify borrower received and acknowledged loan estimate disclosure disclosures within 3 business days of application.", status: "complete", evidence: ["Disclosures sent: 2026-06-27. Acknowledged: 2026-06-29."], reviewedBy: "System", reviewedAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "CC-1028-4", fileId: "JMB-1028", name: "Income document group present", description: "Verify pay stubs covering past 30 days and past 2 years W2s are present.", status: "complete", evidence: ["Pay stubs uploaded for June 2026.", "W2s present for 2024 and 2025."], reviewedBy: "Nina Patel", reviewedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString() },
  { id: "CC-1028-5", fileId: "JMB-1028", name: "Asset document group present", description: "Verify bank statement documentation covers the last 60 consecutive days.", status: "missing", evidence: ["No bank statements uploaded. Required 2-month statements are outstanding."] },
  { id: "CC-1028-6", fileId: "JMB-1028", name: "Property information present", description: "Verify signed purchase contract and MLS datasheet are present.", status: "complete", evidence: ["Signed contract for $560,000 purchase price uploaded."] },
  { id: "CC-1028-7", fileId: "JMB-1028", name: "Recent material changes reviewed", description: "Verify any changes to borrower debt-to-income or credit limits have been assessed.", status: "complete", evidence: ["No changes reported since initial pull."] },

  // JMB-1041
  { id: "CC-1041-1", fileId: "JMB-1041", name: "Identity information present", description: "Verify government-issued photo ID is uploaded, unexpired, and matches application name.", status: "complete", evidence: ["Driver License present. Exp: 2029-04-12."] },
  { id: "CC-1041-2", fileId: "JMB-1041", name: "Required consent captured", description: "Verify borrower electronic signature consent and credit authorization form are signed.", status: "complete", evidence: ["Credit pull authorization present."] },
  { id: "CC-1041-3", fileId: "JMB-1041", name: "Required disclosure acknowledgment present", description: "Verify borrower received and acknowledged loan estimate disclosures.", status: "complete", evidence: ["Acknowledged: 2026-06-18."] },
  { id: "CC-1041-4", fileId: "JMB-1041", name: "Income document group present", description: "Verify income documentation is complete and verified.", status: "needs-review", evidence: ["IRS transcript uploaded on 2026-07-09 indicates income mismatch. Application lists $180,000. IRS files report $210,000."] },
  { id: "CC-1041-5", fileId: "JMB-1041", name: "Asset document group present", description: "Verify bank statement documentation covers the last 60 consecutive days.", status: "complete", evidence: ["Brokerage asset statements present."] },
  { id: "CC-1041-6", fileId: "JMB-1041", name: "Property information present", description: "Verify signed purchase contract and appraisals are complete.", status: "complete", evidence: ["Appraisal matches transaction contract value ($1.2M)."] },
  { id: "CC-1041-7", fileId: "JMB-1041", name: "Recent material changes reviewed", description: "Verify any changes to borrower debt-to-income or credit limits have been assessed.", status: "complete", evidence: ["Credit report refreshed on 2026-07-05. No new debt found."] },
];

export class MockMortgageRepository implements MortgageRepository {
  private db: MockDatabase;

  constructor() {
    this.db = this.loadDatabase();
  }

  private loadDatabase(): MockDatabase {
    // If running in node/server, let's use the global object so changes persist during dev server execution.
    if (typeof global !== "undefined") {
      if (!global.__mockDb) {
        global.__mockDb = this.getSeedData();
      }
      return global.__mockDb;
    }

    // fallback for browser environments
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem("mortgageops_mock_db");
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch (e) {
          // ignore
        }
      }
      const seeded = this.getSeedData();
      window.localStorage.setItem("mortgageops_mock_db", JSON.stringify(seeded));
      return seeded;
    }

    return this.getSeedData();
  }

  private saveDatabase(): void {
    if (typeof global !== "undefined" && global.__mockDb) {
      global.__mockDb = this.db;
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem("mortgageops_mock_db", JSON.stringify(this.db));
    }
  }

  private getSeedData(): MockDatabase {
    return {
      files: JSON.parse(JSON.stringify(INITIAL_FILES)),
      borrowers: JSON.parse(JSON.stringify(INITIAL_BORROWERS)),
      documents: JSON.parse(JSON.stringify(INITIAL_DOCUMENTS)),
      tasks: JSON.parse(JSON.stringify(INITIAL_TASKS)),
      communications: JSON.parse(JSON.stringify(INITIAL_COMMUNICATIONS)),
      events: JSON.parse(JSON.stringify(INITIAL_EVENTS)),
      alerts: JSON.parse(JSON.stringify(INITIAL_ALERTS)),
      complianceChecks: JSON.parse(JSON.stringify(INITIAL_COMPLIANCE_CHECKS))
    };
  }

  async resetDemoData(): Promise<void> {
    this.db = this.getSeedData();
    this.saveDatabase();
  }

  async getDashboardData(role: UserRole): Promise<DashboardData> {
    const files = this.db.files;
    const tasks = this.db.tasks;
    
    // Filter files based on role if necessary
    let filteredFiles = files;
    if (role === "loan-officer") {
      filteredFiles = files.filter(f => f.ownerId === "LO-1");
    } else if (role === "processor") {
      filteredFiles = files.filter(f => f.processorId === "PR-1" || f.stage === "documents-pending" || f.stage === "processing");
    } else if (role === "underwriter") {
      filteredFiles = files.filter(f => f.underwriterId === "UW-1" || f.stage === "underwriting" || f.stage === "conditions");
    }

    const activeFiles = filteredFiles.length;
    const activeLoanVolume = filteredFiles.reduce((acc, curr) => acc + (curr.loanAmount || 0), 0);
    const atRiskFiles = filteredFiles.filter(f => f.health === "at-risk").length;
    const stagnantFiles = filteredFiles.filter(f => f.health === "stagnant").length;
    
    // Overdue tasks
    const overdueTasks = tasks.filter(t => {
      if (t.status !== "overdue" && t.status !== "completed" && new Date(t.dueAt) < new Date()) {
        return true;
      }
      return t.status === "overdue";
    }).filter(t => {
      if (role === "management") return true;
      if (role === "loan-officer") return t.assigneeId === "LO-1";
      if (role === "processor") return t.assigneeId === "PR-1";
      if (role === "underwriter") return t.assigneeId === "UW-1";
      return true;
    }).length;

    // Pipeline Distribution (Management level is organization-wide)
    const pipelineDistribution = [
      { stage: "application-started" as MortgageStage, count: 0, volume: 0 },
      { stage: "documents-pending" as MortgageStage, count: 0, volume: 0 },
      { stage: "processing" as MortgageStage, count: 0, volume: 0 },
      { stage: "underwriting" as MortgageStage, count: 0, volume: 0 },
      { stage: "conditions" as MortgageStage, count: 0, volume: 0 },
      { stage: "approved" as MortgageStage, count: 0, volume: 0 },
      { stage: "closing" as MortgageStage, count: 0, volume: 0 },
    ];

    files.forEach(f => {
      const match = pipelineDistribution.find(p => p.stage === f.stage);
      if (match) {
        match.count++;
        match.volume += (f.loanAmount || 0);
      }
    });

    // Stage Aging
    const stageAging = [
      { stage: "documents-pending" as MortgageStage, avgDays: 6.2, targetDays: 4 },
      { stage: "processing" as MortgageStage, avgDays: 4.1, targetDays: 4 },
      { stage: "underwriting" as MortgageStage, avgDays: 3.8, targetDays: 4 },
      { stage: "conditions" as MortgageStage, avgDays: 5.4, targetDays: 4 },
      { stage: "closing" as MortgageStage, avgDays: 3.1, targetDays: 4 },
    ];

    // Team workload (static mock for demo representation)
    const teamWorkload = [
      { name: "Ethan Brooks", role: "Loan Officer", activeFiles: 5, overdueTasks: 2, status: "Balanced" as const },
      { name: "Sarah Miller", role: "Loan Officer", activeFiles: 5, overdueTasks: 1, status: "Balanced" as const },
      { name: "Robert Green", role: "Loan Officer", activeFiles: 4, overdueTasks: 2, status: "Balanced" as const },
      { name: "Nina Patel", role: "Processor", activeFiles: 8, overdueTasks: 5, status: "Over Capacity" as const },
      { name: "Marcus Vance", role: "Processor", activeFiles: 6, overdueTasks: 1, status: "Balanced" as const },
      { name: "Jordan Lee", role: "Underwriter", activeFiles: 7, overdueTasks: 4, status: "High" as const },
      { name: "Clara Soto", role: "Underwriter", activeFiles: 5, overdueTasks: 0, status: "Balanced" as const },
    ];

    // Recent escalations
    const recentEscalations = this.db.alerts
      .filter(a => a.status === "open")
      .map(a => {
        const file = files.find(f => f.id === a.fileId);
        return {
          id: a.id,
          fileId: a.fileId,
          borrowerName: file ? file.borrowerName : "Unknown Borrower",
          message: a.title + " - " + a.explanation.slice(0, 75) + "...",
          occurredAt: a.detectedAt
        };
      });

    return {
      role,
      kpis: {
        activeFiles,
        activeLoanVolume,
        atRiskFiles,
        stagnantFiles,
        avgCycleTime: 36.4,
        tasksOverdue: overdueTasks
      },
      pipelineDistribution,
      stageAging,
      teamWorkload,
      recentEscalations
    };
  }

  async getFiles(filters?: FileFilters): Promise<MortgageFile[]> {
    let result = [...this.db.files];

    if (filters) {
      if (filters.search) {
        const term = filters.search.toLowerCase();
        result = result.filter(f => 
          f.borrowerName.toLowerCase().includes(term) ||
          f.id.toLowerCase().includes(term) ||
          f.ownerName.toLowerCase().includes(term) ||
          f.propertyCity.toLowerCase().includes(term) ||
          f.propertyState.toLowerCase().includes(term)
        );
      }
      if (filters.stage && filters.stage !== "all") {
        result = result.filter(f => f.stage === filters.stage);
      }
      if (filters.health && filters.health !== "all") {
        result = result.filter(f => f.health === filters.health);
      }
      if (filters.ownerId && filters.ownerId !== "all") {
        result = result.filter(f => f.ownerId === filters.ownerId);
      }
      if (filters.loanType && filters.loanType !== "all") {
        result = result.filter(f => f.loanType.toLowerCase() === filters.loanType?.toLowerCase());
      }
    }

    return result;
  }

  async getFileById(id: string): Promise<MortgageFileDetail | null> {
    const file = this.db.files.find(f => f.id === id);
    if (!file) return null;

    const borrower = this.db.borrowers.find(b => b.id === file.borrowerId) || {
      id: file.borrowerId,
      name: file.borrowerName,
      email: "borrower@synthetic.com",
      phone: "555-0100",
      preferredContactMethod: "email" as const,
      timezone: "America/Chicago"
    };

    const documents = this.db.documents.filter(d => d.fileId === id);
    const tasks = this.db.tasks.filter(t => t.fileId === id);
    const communications = this.db.communications.filter(c => c.fileId === id);
    const events = this.db.events.filter(e => e.fileId === id).sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
    const alerts = this.db.alerts.filter(a => a.fileId === id);
    const complianceChecks = this.db.complianceChecks.filter(cc => cc.fileId === id);

    return {
      file,
      borrower,
      documents,
      tasks,
      communications,
      events,
      alerts,
      complianceChecks
    };
  }

  async updateFileStage(
    id: string,
    stage: MortgageStage,
    reason?: string,
    actor: string = "System User"
  ): Promise<MortgageFile> {
    const fileIndex = this.db.files.findIndex(f => f.id === id);
    if (fileIndex === -1) throw new Error("File not found");

    const file = this.db.files[fileIndex];
    const oldStage = file.stage;
    file.stage = stage;
    file.updatedAt = new Date().toISOString();
    file.daysInStage = 0; // reset staging counter

    // Audit Event
    const eventId = "E-" + Math.random().toString(36).substr(2, 9);
    this.db.events.push({
      id: eventId,
      fileId: id,
      type: "stage-change",
      title: `Stage Changed to ${this.formatStageName(stage)}`,
      description: `Moved from ${this.formatStageName(oldStage)} to ${this.formatStageName(stage)}.${reason ? " Reason: " + reason : ""}`,
      actor,
      occurredAt: new Date().toISOString()
    });

    // Handle health rules dynamically when stage changes
    if (stage === "approved" || stage === "completed" || stage === "closing") {
      file.health = "on-track";
      file.primaryBlocker = undefined;
      // Resolve any alerts
      this.db.alerts.filter(a => a.fileId === id && a.status === "open").forEach(a => {
        a.status = "resolved";
      });
    }

    this.saveDatabase();
    return file;
  }

  async createTask(input: CreateTaskInput, actor: string = "System User"): Promise<Task> {
    const taskId = "T-" + Math.random().toString(36).substr(2, 9);
    const task: Task = {
      id: taskId,
      fileId: input.fileId,
      title: input.title,
      description: input.description,
      assigneeId: input.assigneeId,
      assigneeName: input.assigneeName,
      status: "open",
      priority: input.priority,
      dueAt: input.dueAt,
      createdAt: new Date().toISOString()
    };

    this.db.tasks.push(task);

    // Audit Event
    const eventId = "E-" + Math.random().toString(36).substr(2, 9);
    this.db.events.push({
      id: eventId,
      fileId: input.fileId,
      type: "task-created",
      title: "Task Created",
      description: `Task "${input.title}" created and assigned to ${input.assigneeName}.`,
      actor,
      occurredAt: new Date().toISOString()
    });

    // Update counts on file
    const file = this.db.files.find(f => f.id === input.fileId);
    if (file) {
      file.openTaskCount++;
      file.updatedAt = new Date().toISOString();
    }

    this.saveDatabase();
    return task;
  }

  async updateTaskStatus(id: string, status: TaskStatus, actor: string = "System User"): Promise<Task> {
    const taskIndex = this.db.tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) throw new Error("Task not found");

    const task = this.db.tasks[taskIndex];
    const oldStatus = task.status;
    task.status = status;
    if (status === "completed") {
      task.completedAt = new Date().toISOString();
    }

    // Audit Event
    const eventId = "E-" + Math.random().toString(36).substr(2, 9);
    this.db.events.push({
      id: eventId,
      fileId: task.fileId,
      type: "task-completed",
      title: status === "completed" ? "Task Completed" : `Task Status Updated`,
      description: `Task "${task.title}" updated from ${oldStatus} to ${status}.`,
      actor,
      occurredAt: new Date().toISOString()
    });

    // Update counts on file
    const file = this.db.files.find(f => f.id === task.fileId);
    if (file) {
      if (status === "completed" && oldStatus !== "completed") {
        file.openTaskCount = Math.max(0, file.openTaskCount - 1);
        if (oldStatus === "overdue") {
          file.overdueTaskCount = Math.max(0, file.overdueTaskCount - 1);
        }
      } else if (status === "overdue" && oldStatus !== "overdue") {
        file.overdueTaskCount++;
      } else if (status === "open" && oldStatus === "completed") {
        file.openTaskCount++;
      }
      file.updatedAt = new Date().toISOString();
    }

    this.saveDatabase();
    return task;
  }

  async getAlerts(filters?: AlertFilters): Promise<AIAlert[]> {
    let result = [...this.db.alerts];

    if (filters) {
      if (filters.status && filters.status !== "all") {
        result = result.filter(a => a.status === filters.status);
      }
      if (filters.type && filters.type !== "all") {
        result = result.filter(a => a.type === filters.type);
      }
    }

    return result;
  }

  async updateAlertStatus(
    id: string,
    status: "resolved" | "dismissed"
  ): Promise<AIAlert> {
    const alertIndex = this.db.alerts.findIndex(a => a.id === id);
    if (alertIndex === -1) throw new Error("Alert not found");

    const alert = this.db.alerts[alertIndex];
    alert.status = status;

    // Audit Event
    const eventId = "E-" + Math.random().toString(36).substr(2, 9);
    this.db.events.push({
      id: eventId,
      fileId: alert.fileId,
      type: status === "resolved" ? "alert-resolved" : "review",
      title: `AI Alert ${status === 'resolved' ? 'Resolved' : 'Dismissed'}`,
      description: `Alert "${alert.title}" was marked ${status} by processor/underwriter.`,
      actor: "Operations User",
      occurredAt: new Date().toISOString()
    });

    this.saveDatabase();
    return alert;
  }

  async getComplianceQueue(): Promise<ComplianceQueueItem[]> {
    // In compliance view, we see files in underwriting, conditions, and documents-pending
    const activeFiles = this.db.files.filter(f => 
      f.stage === "underwriting" || 
      f.stage === "conditions" || 
      f.stage === "documents-pending" || 
      f.stage === "processing"
    );

    return activeFiles.map(f => {
      const checks = this.db.complianceChecks.filter(cc => cc.fileId === f.id);
      const completion = checks.filter(cc => cc.status === "complete" || cc.status === "not-applicable").length;
      const flags = checks.filter(cc => cc.status === "needs-review" || cc.status === "missing").length;

      return {
        fileId: f.id,
        borrowerName: f.borrowerName,
        stage: f.stage,
        checklistCompletion: completion,
        checklistTotal: checks.length || 7, // default to 7 if not seeded
        openFlagCount: flags,
        reviewerName: f.underwriterName,
        updatedAt: f.updatedAt
      };
    });
  }

  async updateComplianceCheck(
    fileId: string,
    checkId: string,
    status: ComplianceCheckStatus,
    reviewer: string = "Compliance Specialist"
  ): Promise<ComplianceCheck> {
    const checkIndex = this.db.complianceChecks.findIndex(cc => cc.fileId === fileId && cc.id === checkId);
    if (checkIndex === -1) throw new Error("Compliance check not found");

    const check = this.db.complianceChecks[checkIndex];
    check.status = status;
    check.reviewedBy = reviewer;
    check.reviewedAt = new Date().toISOString();

    // Audit Event
    const eventId = "E-" + Math.random().toString(36).substr(2, 9);
    this.db.events.push({
      id: eventId,
      fileId,
      type: "review",
      title: `Compliance Item Reviewed`,
      description: `Compliance checklist item "${check.name}" reviewed and marked as ${status}.`,
      actor: reviewer,
      occurredAt: new Date().toISOString()
    });

    // Check if resolving this check updates files issues
    if (check.name.includes("Asset") && status === "complete") {
      // Find missing documents for assets, mark them received
      this.db.documents
        .filter(d => d.fileId === fileId && d.category === "assets" && d.status === "missing")
        .forEach(d => {
          d.status = "received";
          d.receivedAt = new Date().toISOString();
        });
      
      // Update file health
      const file = this.db.files.find(f => f.id === fileId);
      if (file) {
        file.health = "on-track";
        file.primaryBlocker = undefined;
        file.completenessPercent = 100;
        file.updatedAt = new Date().toISOString();
      }
    }

    this.saveDatabase();
    return check;
  }

  private formatStageName(stage: MortgageStage): string {
    return stage
      .split("-")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }
}
