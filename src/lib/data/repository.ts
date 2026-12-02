import {
  UserRole,
  DashboardData,
  MortgageFile,
  MortgageFileDetail,
  FileFilters,
  MortgageStage,
  Task,
  TaskStatus,
  TaskPriority,
  AIAlert,
  AIAlertType,
  ComplianceCheck,
  ComplianceCheckStatus
} from "@/types/domain";

export interface CreateTaskInput {
  fileId: string;
  title: string;
  description?: string;
  assigneeId: string;
  assigneeName: string;
  priority: TaskPriority;
  dueAt: string;
}

export interface AlertFilters {
  status?: "open" | "resolved" | "dismissed" | "all";
  type?: AIAlertType | "all";
}

export interface ComplianceQueueItem {
  fileId: string;
  borrowerName: string;
  stage: MortgageStage;
  checklistCompletion: number;
  checklistTotal: number;
  openFlagCount: number;
  reviewerName?: string;
  updatedAt: string;
}

export interface MortgageRepository {
  getDashboardData(role: UserRole): Promise<DashboardData>;
  getFiles(filters?: FileFilters): Promise<MortgageFile[]>;
  getFileById(id: string): Promise<MortgageFileDetail | null>;
  updateFileStage(
    id: string,
    stage: MortgageStage,
    reason?: string,
    actor?: string
  ): Promise<MortgageFile>;
  createTask(input: CreateTaskInput, actor?: string): Promise<Task>;
  updateTaskStatus(id: string, status: TaskStatus, actor?: string): Promise<Task>;
  getAlerts(filters?: AlertFilters): Promise<AIAlert[]>;
  updateAlertStatus(
    id: string,
    status: "resolved" | "dismissed"
  ): Promise<AIAlert>;
  getComplianceQueue(): Promise<ComplianceQueueItem[]>;
  updateComplianceCheck(
    fileId: string,
    checkId: string,
    status: ComplianceCheckStatus,
    reviewer?: string
  ): Promise<ComplianceCheck>;
  resetDemoData(): Promise<void>;
}

// Global factory function to get the current repository implementation
import { MockMortgageRepository } from "./repositories/mock-repository";

let repositoryInstance: MortgageRepository | null = null;

export function getRepository(): MortgageRepository {
  if (!repositoryInstance) {
    // For this POC, we always default to mock mode.
    // If Supabase mode is configured later, we can toggle it here.
    const mode = process.env.NEXT_PUBLIC_DATA_MODE || process.env.DATA_MODE || "mock";
    if (mode === "supabase") {
      // In a real application, we would load the supabase repository here.
      // For this POC, we will use mock repository but can log a warning or toggle it if implemented.
      repositoryInstance = new MockMortgageRepository();
    } else {
      repositoryInstance = new MockMortgageRepository();
    }
  }
  return repositoryInstance;
}
