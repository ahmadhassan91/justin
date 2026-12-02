import { getRepository } from "../data/repository";

export interface AIFileSummary {
  summary: string;
  bulletPoints: string[];
  lastUpdated: string;
}

export interface AIRecommendation {
  action: string;
  reason: string;
  recommendedChannel: "email" | "phone" | "sms" | "meeting";
  draftSubject?: string;
  draftBody?: string;
}

export interface DraftFollowUpInput {
  fileId: string;
  channel: "email" | "phone" | "sms";
  customInstructions?: string;
}

export interface CommunicationDraft {
  channel: "email" | "phone" | "sms";
  recipient: string;
  subject?: string;
  body: string;
}

export interface ManagementBrief {
  brief: string;
  stagnantCount: number;
  atRiskCount: number;
  topBottleneck: string;
  topBottleneckPercent: number;
}

export interface AIService {
  summarizeFile(fileId: string): Promise<AIFileSummary>;
  recommendNextAction(fileId: string): Promise<AIRecommendation>;
  draftFollowUp(input: DraftFollowUpInput): Promise<CommunicationDraft>;
  generateManagementBrief(): Promise<ManagementBrief>;
}

export class MockAIService implements AIService {
  async summarizeFile(fileId: string): Promise<AIFileSummary> {
    const repo = getRepository();
    const detail = await repo.getFileById(fileId);
    
    if (!detail) {
      return {
        summary: "No mortgage file record located.",
        bulletPoints: [],
        lastUpdated: new Date().toISOString()
      };
    }

    const { file, documents, tasks, alerts } = detail;

    if (fileId === "JMB-1028") {
      return {
        summary: "Maria Rodriguez is seeking a $450,000 conventional mortgage for a property in Austin, Texas. Identity and income documentation are present. The file has remained in Documents Pending for six days because two months of bank statements are missing. Two borrower follow-ups have been recorded without a response. No internal processing task is currently blocking progress.",
        bulletPoints: [
          "No meaningful activity in 6 days",
          "Missing borrower-supplied bank statements",
          "Two unanswered follow-ups",
          "Target close date approaching"
        ],
        lastUpdated: new Date().toISOString()
      };
    }

    if (fileId === "JMB-1041") {
      return {
        summary: "David Chen is seeking a $925,000 Jumbo mortgage for a property in Seattle, Washington. Document collection is complete, but underwriting has flagged an income discrepancy. The newly imported IRS tax transcripts reflect self-employment income of $210,000, which conflicts with the application estimate of $180,000. An urgent review task is assigned to Jordan Lee.",
        bulletPoints: [
          "Income discrepancy flagged: application ($180k) vs. IRS transcript ($210k)",
          "Underwriting review task is open",
          "High-value loan ($925k) is in Underwriting for 3 days"
        ],
        lastUpdated: new Date().toISOString()
      };
    }

    // Default generator based on file properties
    const missingDocs = documents.filter(d => d.status === "missing");
    const openTasks = tasks.filter(t => t.status !== "completed");
    
    let summaryText = `${file.borrowerName} is seeking a $${file.loanAmount?.toLocaleString()} ${file.loanType} mortgage for a property in ${file.propertyCity}, ${file.propertyState}. `;
    summaryText += `The file is currently in the ${file.stage.replace("-", " ")} stage. `;
    
    const bulletPoints = [];

    if (file.health === "stagnant" || file.health === "at-risk") {
      summaryText += `It has been flagged as ${file.health} due to ${file.primaryBlocker || "prolonged inactivity"}. `;
      bulletPoints.push(`Flagged as ${file.health} for ${file.daysInStage} days`);
    } else {
      summaryText += `The file is currently on-track. `;
      bulletPoints.push(`Progressing normally in ${file.stage.replace("-", " ")}`);
    }

    if (missingDocs.length > 0) {
      const names = missingDocs.map(d => d.name).join(", ");
      summaryText += `Missing required documents: ${names}. `;
      bulletPoints.push(`Missing documentation: ${names}`);
    }

    if (openTasks.length > 0) {
      summaryText += `There are ${openTasks.length} open tasks assigned.`;
      bulletPoints.push(`${openTasks.length} open tasks pending completion`);
    }

    return {
      summary: summaryText,
      bulletPoints: bulletPoints.length > 0 ? bulletPoints : ["All records appear current", "No immediate actions required"],
      lastUpdated: new Date().toISOString()
    };
  }

  async recommendNextAction(fileId: string): Promise<AIRecommendation> {
    const repo = getRepository();
    const detail = await repo.getFileById(fileId);

    if (!detail) {
      return {
        action: "Create contact outreach",
        reason: "File details are missing.",
        recommendedChannel: "email"
      };
    }

    const { file, documents } = detail;

    if (fileId === "JMB-1028") {
      return {
        action: "Escalated borrower follow-up",
        reason: "Previous email follow-ups have not received a response. A phone follow-up task and a concise document reminder are recommended.",
        recommendedChannel: "email",
        draftSubject: "Documents needed to keep your mortgage file moving",
        draftBody: `Hi Maria,

I wanted to follow up on the bank statements needed to continue moving your mortgage file forward. We are still waiting for the requested statements, and receiving them will allow the processing team to continue its review.

Please reply if you have already sent them or need help identifying the required documents.

Thank you,
Ethan`
      };
    }

    if (fileId === "JMB-1041") {
      return {
        action: "Conduct Underwriting Reconciliation",
        reason: "Reconcile David Chen's tax transcript Schedule C with the loan application details. A mismatch exists in the verified income field.",
        recommendedChannel: "phone"
      };
    }

    // Default recommendations based on stage and health
    if (file.health === "stagnant" && file.primaryBlocker?.includes("document")) {
      return {
        action: "Send Urgencies Reminder",
        reason: `Borrower has been in ${file.stage.replace("-", " ")} stage for ${file.daysInStage} days with outstanding documents.`,
        recommendedChannel: "email"
      };
    }

    if (file.stage === "new-lead") {
      return {
        action: "Schedule Lead Discovery Outreach",
        reason: "New inbound lead captured. Perform credit capability check and setup introduction call.",
        recommendedChannel: "phone"
      };
    }

    return {
      action: file.nextAction || "Review outstanding tasks",
      reason: "Ensure file progresses to the next operational milestone.",
      recommendedChannel: "email"
    };
  }

  async draftFollowUp(input: DraftFollowUpInput): Promise<CommunicationDraft> {
    const repo = getRepository();
    const detail = await repo.getFileById(input.fileId);
    
    if (!detail) {
      return {
        channel: input.channel,
        recipient: "Borrower",
        body: "Hello, I wanted to follow up on your mortgage application."
      };
    }

    const { file, borrower, documents } = detail;
    const missingDocs = documents.filter(d => d.status === "missing").map(d => d.name);
    const missingText = missingDocs.length > 0 ? missingDocs.join(", ") : "missing documentation";

    if (input.fileId === "JMB-1028") {
      return {
        channel: input.channel,
        recipient: borrower.name,
        subject: "Documents needed to keep your mortgage file moving",
        body: `Hi Maria,

I wanted to follow up on the bank statements needed to continue moving your mortgage file forward. We are still waiting for the requested statements, and receiving them will allow the processing team to continue its review.

Please reply if you have already sent them or need help identifying the required documents.

Thank you,
Ethan Brooks
Mortgage Operations Team`
      };
    }

    // Generic drafting
    let subject = `Follow-up regarding your mortgage application JMB-${file.id}`;
    let body = `Hi ${borrower.name},

I hope you are doing well. I wanted to follow up regarding your mortgage application for the property in ${file.propertyCity}. 

`;

    if (missingDocs.length > 0) {
      body += `To keep your application moving forward, our operations team needs to collect the following outstanding documents:
- ${missingDocs.join("\n- ")}

You can upload these files securely through your borrower portal.
`;
    } else {
      body += `We are currently processing your application and will reach out if we require any additional information.
`;
    }

    body += `\nIf you have any questions, please let us know.

Best regards,
${file.ownerName}
MortgageOps AI Team`;

    if (input.channel === "sms") {
      return {
        channel: "sms",
        recipient: borrower.phone,
        body: `Hi ${borrower.name}, this is ${file.ownerName} from MortgageOps AI. We need some bank statements or outstanding documents to move your loan forward. Please check your email or portal for details. Thanks!`
      };
    }

    if (input.channel === "phone") {
      return {
        channel: "phone",
        recipient: borrower.name,
        body: `Call Script:
- Introduce yourself as ${file.ownerName} from MortgageOps AI.
- Explain that you are calling about the mortgage file ${file.id} for the property in ${file.propertyCity}.
- Inform them that we are waiting on ${missingText}.
- Ask if they have run into any issues obtaining these documents, and offer help.
- Reiterate that getting these in quickly helps ensure we hit the target close date of ${file.targetCloseDate || "schedule"}.`
      };
    }

    return {
      channel: "email",
      recipient: borrower.name,
      subject,
      body
    };
  }

  async generateManagementBrief(): Promise<ManagementBrief> {
    const repo = getRepository();
    const dashboard = await repo.getDashboardData("management");

    return {
      brief: `Nine files are currently stagnant. Document collection is the largest source of delay, accounting for 44% of active bottlenecks. The processing team has five files with overdue handoffs. Three files should be reviewed today because they combine high loan value with prolonged inactivity.`,
      stagnantCount: dashboard.kpis.stagnantFiles,
      atRiskCount: dashboard.kpis.atRiskFiles,
      topBottleneck: "Missing borrower documents",
      topBottleneckPercent: 44
    };
  }
}

// Global factory function to get the current AI service implementation
let aiServiceInstance: AIService | null = null;

export function getAIService(): AIService {
  if (!aiServiceInstance) {
    aiServiceInstance = new MockAIService();
  }
  return aiServiceInstance;
}
