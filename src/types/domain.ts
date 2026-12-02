export type UserRole =
  | "management"
  | "loan-officer"
  | "processor"
  | "underwriter";

export type MortgageStage =
  | "new-lead"
  | "contacted"
  | "application-started"
  | "documents-pending"
  | "processing"
  | "underwriting"
  | "conditions"
  | "approved"
  | "closing"
  | "completed"
  | "withdrawn";

export type FileHealth =
  | "on-track"
  | "needs-attention"
  | "at-risk"
  | "stagnant";

export interface MortgageFile {
  id: string; // e.g. JMB-1028
  borrowerId: string;
  borrowerName: string;
  stage: MortgageStage;
  health: FileHealth;
  loanType: string;
  loanAmount: number | null;
  estimatedPropertyValue?: number | null;
  propertyCity: string;
  propertyState: string;
  ownerId: string;
  ownerName: string;
  processorId?: string;
  processorName?: string;
  underwriterId?: string;
  underwriterName?: string;
  daysInStage: number;
  completenessPercent: number;
  targetCloseDate?: string;
  lastMeaningfulActivityAt: string;
  nextAction: string;
  primaryBlocker?: string;
  openTaskCount: number;
  overdueTaskCount: number;
  openConditionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Borrower {
  id: string;
  name: string;
  email: string;
  phone: string;
  preferredContactMethod: "email" | "phone" | "sms";
  timezone: string;
}

export type DocumentStatus =
  | "received"
  | "missing"
  | "needs-review"
  | "expired";

export interface DocumentRecord {
  id: string;
  fileId: string;
  category: "identity" | "income" | "assets" | "property" | "disclosures";
  name: string;
  status: DocumentStatus;
  requestedAt?: string;
  receivedAt?: string;
  reviewedAt?: string;
  source?: string;
}

export type TaskStatus =
  | "open"
  | "in-progress"
  | "completed"
  | "overdue";

export type TaskPriority =
  | "low"
  | "medium"
  | "high"
  | "urgent";

export interface Task {
  id: string;
  fileId: string;
  title: string;
  description?: string;
  assigneeId: string;
  assigneeName: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt: string;
  completedAt?: string;
  createdAt: string;
}

export interface Communication {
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

export interface FileEvent {
  id: string;
  fileId: string;
  type:
    | "stage-change"
    | "document-received"
    | "task-created"
    | "task-completed"
    | "communication"
    | "alert-created"
    | "alert-resolved"
    | "owner-changed"
    | "review";
  title: string;
  description: string;
  actor: string;
  occurredAt: string;
}

export type AIAlertType =
  | "stagnation"
  | "missing-information"
  | "overdue-handoff"
  | "human-review"
  | "communication";

export type AlertSeverity =
  | "info"
  | "warning"
  | "high";

export interface AIAlert {
  id: string;
  fileId: string;
  type: AIAlertType;
  severity: AlertSeverity;
  title: string;
  explanation: string;
  recommendation: string;
  status: "open" | "resolved" | "dismissed";
  detectedAt: string;
}

export type ComplianceCheckStatus =
  | "complete"
  | "missing"
  | "needs-review"
  | "not-applicable";

export interface ComplianceCheck {
  id: string;
  fileId: string;
  name: string;
  description: string;
  status: ComplianceCheckStatus;
  evidence: string[];
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface MortgageFileDetail {
  file: MortgageFile;
  borrower: Borrower;
  documents: DocumentRecord[];
  tasks: Task[];
  communications: Communication[];
  events: FileEvent[];
  alerts: AIAlert[];
  complianceChecks: ComplianceCheck[];
}

export interface DashboardData {
  role: UserRole;
  kpis: {
    activeFiles: number;
    activeLoanVolume: number;
    atRiskFiles: number;
    stagnantFiles: number;
    avgCycleTime: number; // in days
    tasksOverdue: number;
  };
  pipelineDistribution: Array<{
    stage: MortgageStage;
    count: number;
    volume: number;
  }>;
  stageAging: Array<{
    stage: MortgageStage;
    avgDays: number;
    targetDays: number;
  }>;
  teamWorkload: Array<{
    name: string;
    role: string;
    activeFiles: number;
    overdueTasks: number;
    status: "Balanced" | "High" | "Over Capacity";
  }>;
  recentEscalations: Array<{
    id: string;
    fileId: string;
    borrowerName: string;
    message: string;
    occurredAt: string;
  }>;
}

export interface FileFilters {
  search?: string;
  stage?: MortgageStage | "all";
  health?: FileHealth | "all";
  ownerId?: string | "all";
  loanType?: string | "all";
}
