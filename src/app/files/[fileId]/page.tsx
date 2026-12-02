"use client";

import React, { useState, useEffect } from "react";
import { useRole } from "@/context/RoleContext";
import { 
  MortgageFileDetail, 
  MortgageStage, 
  FileHealth,
  TaskPriority,
  TaskStatus,
  DocumentStatus,
  ComplianceCheckStatus
} from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { getAIService } from "@/lib/ai/mock-ai-service";
import { useParams, useRouter } from "next/navigation";
import { 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Calendar, 
  User, 
  FileText, 
  Mail, 
  Phone, 
  Plus, 
  TrendingUp, 
  ArrowLeft,
  ChevronRight,
  FlameKindling,
  History,
  MessageCircle,
  ShieldCheck,
  MoreHorizontal
} from "lucide-react";

export default function FileDetail360Page() {
  const params = useParams();
  const router = useRouter();
  const { role } = useRole();
  const fileId = params.fileId as string;

  const [detail, setDetail] = useState<MortgageFileDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "documents" | "tasks" | "communications" | "activity">("overview");

  // AI rails states
  const [aiSummary, setAiSummary] = useState<string>("");
  const [aiBullets, setAiBullets] = useState<string[]>([]);
  const [aiRecommendation, setAiRecommendation] = useState<{ action: string; reason: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Modals
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [draftContent, setDraftContent] = useState<{ subject?: string; body: string } | null>(null);

  // Create Task Form State
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("LO-1");
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");
  const [taskDesc, setTaskDesc] = useState("");

  // Change Stage Form State
  const [targetStage, setTargetStage] = useState<MortgageStage>("application-started");
  const [stageReason, setStageReason] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const repo = getRepository();
      const res = await repo.getFileById(fileId);
      if (res) {
        setDetail(res);
        setTargetStage(res.file.stage);
        
        // Fetch AI analysis
        const aiService = getAIService();
        const summary = await aiService.summarizeFile(fileId);
        const recommendation = await aiService.recommendNextAction(fileId);
        
        setAiSummary(summary.summary);
        setAiBullets(summary.bulletPoints);
        setAiRecommendation({
          action: recommendation.action,
          reason: recommendation.reason
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fileId]);

  const handleRegenerateAI = async () => {
    setAiLoading(true);
    // Simulate loading for 1 sec
    await new Promise(r => setTimeout(r, 1000));
    const aiService = getAIService();
    const summary = await aiService.summarizeFile(fileId);
    setAiSummary(summary.summary);
    setAiBullets(summary.bulletPoints);
    setAiLoading(false);
  };

  const handleOpenDraft = async () => {
    const aiService = getAIService();
    const draft = await aiService.draftFollowUp({ fileId, channel: "email" });
    setDraftContent({
      subject: draft.subject,
      body: draft.body
    });
    setDraftModalOpen(true);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle) return;
    try {
      const repo = getRepository();
      const actorName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      const assigneeNames: Record<string, string> = {
        "LO-1": "Ethan Brooks",
        "PR-1": "Nina Patel",
        "UW-1": "Jordan Lee",
        "B-1028": "Maria Rodriguez",
        "B-1041": "David Chen"
      };

      await repo.createTask({
        fileId,
        title: taskTitle,
        description: taskDesc,
        assigneeId: taskAssignee,
        assigneeName: assigneeNames[taskAssignee] || "Unassigned",
        priority: taskPriority,
        dueAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString() // 2 days from now
      }, actorName);

      setTaskModalOpen(false);
      setTaskTitle("");
      setTaskDesc("");
      fetchData();
      alert("Task created and recorded in timeline.");
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleTask = async (taskId: string, currentStatus: TaskStatus) => {
    try {
      const repo = getRepository();
      const nextStatus = currentStatus === "completed" ? "open" : "completed";
      const actorName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      await repo.updateTaskStatus(taskId, nextStatus, actorName);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleChangeStage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const repo = getRepository();
      const actorName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      await repo.updateFileStage(fileId, targetStage, stageReason, actorName);
      setStageModalOpen(false);
      setStageReason("");
      fetchData();
      alert(`File moved to ${targetStage.replace("-", " ")}`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEscalate = () => {
    alert("Simulation Note: This file has been escalated. An operational alert was routed to Sarah Jenkins (Director).");
  };

  const handleUpdateCheck = async (checkId: string, currentStatus: ComplianceCheckStatus) => {
    try {
      const repo = getRepository();
      const nextStatus = currentStatus === "complete" ? "needs-review" : "complete";
      const actorName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      await repo.updateComplianceCheck(fileId, checkId, nextStatus, actorName);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-400">Loading mortgage file details...</div>;
  }

  if (!detail) {
    return <div className="text-center py-20 text-slate-400">File not found.</div>;
  }

  const { file, borrower, documents, tasks, communications, events, complianceChecks } = detail;

  const isStagnant = file.health === "stagnant";

  return (
    <div className="space-y-6">
      {/* Back to directory */}
      <button 
        onClick={() => router.push(`/files?role=${role}`)}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Files Directory
      </button>

      {/* Header Info Panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{borrower.name}</h1>
              <span className="text-sm font-bold text-slate-400 uppercase bg-slate-100 px-2 py-0.5 rounded">
                {file.id}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 font-semibold">
              <span>{file.loanType} Mortgage</span>
              <span>•</span>
              <span>Amount: ${file.loanAmount?.toLocaleString()}</span>
              <span>•</span>
              <span>Property: {file.propertyCity}, {file.propertyState}</span>
              <span>•</span>
              <span>Owner: {file.ownerName}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            <button
              onClick={() => setTaskModalOpen(true)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
            >
              Create Task
            </button>
            <button
              onClick={handleEscalate}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
            >
              Escalate File
            </button>
            <button
              onClick={() => setStageModalOpen(true)}
              className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
            >
              Change Stage
            </button>
          </div>
        </div>

        {/* Stagnancy Alert Banner */}
        {isStagnant && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-amber-800">Operational Delay Alert: Stagnant File</p>
                <p className="text-[11px] text-amber-700 font-medium">
                  This file has spent 6 days in Documents Pending with no activity. Target close date is approaching.
                </p>
              </div>
            </div>
            <button
              onClick={handleOpenDraft}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow transition self-start sm:self-auto cursor-pointer"
            >
              Review Recommended Action
            </button>
          </div>
        )}
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3 width) - Tabs and content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tabs header */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex border-b border-slate-200 overflow-x-auto">
              {[
                { id: "overview", label: "Overview" },
                { id: "documents", label: "Documents" },
                { id: "tasks", label: `Tasks (${tasks.length})` },
                { id: "communications", label: "Communications" },
                { id: "activity", label: "Activity" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                    activeTab === tab.id 
                      ? "border-b-indigo-600 text-indigo-600 bg-indigo-50/10" 
                      : "border-b-transparent text-slate-400 hover:text-slate-700 hover:bg-slate-50/50"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content rendering */}
            <div className="p-6">
              {/* Overview Tab */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Borrower profile */}
                    <div className="space-y-3">
                      <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">Borrower Profile</h3>
                      <div className="grid grid-cols-2 gap-y-3 text-xs">
                        <span className="text-slate-400">Email</span>
                        <span className="font-semibold text-slate-700">{borrower.email}</span>
                        <span className="text-slate-400">Phone</span>
                        <span className="font-semibold text-slate-700">{borrower.phone}</span>
                        <span className="text-slate-400">Preferred Channel</span>
                        <span className="font-bold text-indigo-600 uppercase">{borrower.preferredContactMethod}</span>
                        <span className="text-slate-400">Timezone</span>
                        <span className="font-semibold text-slate-700">{borrower.timezone}</span>
                      </div>
                    </div>

                    {/* Loan summary */}
                    <div className="space-y-3">
                      <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">Loan Summary</h3>
                      <div className="grid grid-cols-2 gap-y-3 text-xs">
                        <span className="text-slate-400">Loan Type</span>
                        <span className="font-semibold text-slate-700">{file.loanType}</span>
                        <span className="text-slate-400">Loan Amount</span>
                        <span className="font-extrabold text-slate-800">${file.loanAmount?.toLocaleString()}</span>
                        <span className="text-slate-400">Property Value</span>
                        <span className="font-semibold text-slate-700">${file.estimatedPropertyValue?.toLocaleString() || "N/A"}</span>
                        <span className="text-slate-400">Target Close</span>
                        <span className="font-bold text-indigo-600">{file.targetCloseDate || "TBD"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Progress tracker */}
                  <div className="space-y-3">
                    <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">Pipeline Milestone</h3>
                    <div className="flex items-center justify-between py-2 overflow-x-auto gap-4">
                      {["application-started", "documents-pending", "processing", "underwriting", "conditions", "approved", "closing"].map((stg, i) => {
                        const stages = ["application-started", "documents-pending", "processing", "underwriting", "conditions", "approved", "closing"];
                        const currentIdx = stages.indexOf(file.stage);
                        const isDone = stages.indexOf(stg) < currentIdx;
                        const isCurrent = stg === file.stage;

                        return (
                          <div key={stg} className="flex items-center gap-1.5 min-w-max">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              isDone ? 'bg-indigo-600 text-white' : isCurrent ? 'bg-indigo-600 text-white border-2 border-indigo-200' : 'bg-slate-100 text-slate-400 border'
                            }`}>
                              {isDone ? "✓" : i + 1}
                            </span>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${
                              isCurrent ? 'text-indigo-600' : isDone ? 'text-slate-700' : 'text-slate-400'
                            }`}>
                              {stg.replace("-", " ")}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Blockers */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-slate-900 text-xs">Current Verification Blockers</h4>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        isStagnant ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {file.health}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {file.primaryBlocker 
                        ? `The file is currently blocked by: ${file.primaryBlocker}. Please review missing checklist items.`
                        : "No active processing blockers registered."}
                    </p>
                  </div>
                </div>
              )}

              {/* Documents Tab */}
              {activeTab === "documents" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-slate-900 text-sm">Documentation Checklists</h3>
                    <span className="text-xs text-slate-500 font-semibold">5 of 6 required categories complete</span>
                  </div>

                  <div className="space-y-4">
                    {documents.map((doc) => {
                      const statusStyles = {
                        received: "bg-emerald-50 text-emerald-700 border-emerald-100",
                        missing: "bg-red-50 text-red-700 border-red-100 animate-pulse",
                        "needs-review": "bg-amber-50 text-amber-700 border-amber-100",
                        expired: "bg-slate-100 text-slate-600"
                      };

                      return (
                        <div key={doc.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                              Category: {doc.category}
                            </span>
                            <h4 className="text-sm font-bold text-slate-800">{doc.name}</h4>
                            {doc.receivedAt && (
                              <div className="text-[10px] text-slate-500 font-medium">
                                Received via {doc.source || "Portal"} on {new Date(doc.receivedAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${statusStyles[doc.status]}`}>
                              {doc.status.replace("-", " ")}
                            </span>
                            
                            <button
                              onClick={async () => {
                                const repo = getRepository();
                                // toggle status for demo
                                const nextStat: DocumentStatus = doc.status === "received" ? "missing" : "received";
                                doc.status = nextStat;
                                if (nextStat === "received") doc.receivedAt = new Date().toISOString();
                                await repo.updateComplianceCheck(fileId, "CC-1028-5", nextStat === "received" ? "complete" : "missing");
                                fetchData();
                              }}
                              className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold rounded shadow-sm transition cursor-pointer"
                            >
                              Toggle
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tasks Tab */}
              {activeTab === "tasks" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-slate-900 text-sm">Action Checklist</h3>
                    <button
                      onClick={() => setTaskModalOpen(true)}
                      className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded text-[10px] font-bold cursor-pointer"
                    >
                      + Add Task
                    </button>
                  </div>

                  <div className="space-y-3">
                    {tasks.map((task) => (
                      <div key={task.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-3">
                        <button
                          onClick={() => handleToggleTask(task.id, task.status)}
                          className="mt-0.5 cursor-pointer"
                        >
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                            task.status === 'completed' 
                              ? 'bg-indigo-600 border-indigo-600 text-white' 
                              : 'bg-white border-slate-350 hover:border-slate-400'
                          }`}>
                            {task.status === 'completed' && "✓"}
                          </div>
                        </button>
                        
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold ${
                              task.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}>
                              {task.title}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                              task.priority === 'urgent' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {task.priority}
                            </span>
                          </div>
                          {task.description && (
                            <p className="text-[11px] text-slate-500 leading-normal">{task.description}</p>
                          )}
                          <div className="text-[10px] text-slate-400 flex items-center gap-2 font-medium">
                            <span>Assignee: {task.assigneeName}</span>
                            <span>•</span>
                            <span>Due: {new Date(task.dueAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Communications Tab */}
              {activeTab === "communications" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-slate-900 text-sm">Synthetic Communications Timeline</h3>
                    <button
                      onClick={handleOpenDraft}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-indigo-300" />
                      Draft with AI
                    </button>
                  </div>

                  <div className="relative border-l border-slate-200 pl-4 ml-2 space-y-6 py-2">
                    {communications.map((comm) => {
                      const commIcons = {
                        email: <Mail className="w-3.5 h-3.5 text-slate-500" />,
                        phone: <Phone className="w-3.5 h-3.5 text-slate-500" />,
                        "internal-note": <FileText className="w-3.5 h-3.5 text-indigo-500" />,
                        sms: <MessageCircle className="w-3.5 h-3.5 text-slate-500" />
                      };

                      return (
                        <div key={comm.id} className="relative space-y-1">
                          {/* Circle indicator on timeline border */}
                          <div className="absolute -left-[25px] top-1 p-1 bg-white border border-slate-200 rounded-full shadow-sm">
                            {commIcons[comm.type]}
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              {comm.direction} · {comm.type.replace("-", " ")}
                            </span>
                            <span className="text-[10px] text-slate-400 font-semibold">
                              {new Date(comm.occurredAt).toLocaleString()}
                            </span>
                          </div>
                          
                          <h4 className="text-xs font-bold text-slate-800">
                            {comm.subject || comm.participant}
                          </h4>
                          
                          <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            {comm.summary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Activity Tab */}
              {activeTab === "activity" && (
                <div className="space-y-6">
                  <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">Audit Logs</h3>
                  
                  <div className="relative border-l border-slate-200 pl-4 ml-2 space-y-6 py-2">
                    {events.map((event) => (
                      <div key={event.id} className="relative space-y-1">
                        <div className="absolute -left-[24px] top-1 w-3.5 h-3.5 bg-slate-200 border-2 border-white rounded-full" />
                        
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">{event.title}</span>
                          <span className="text-[10px] text-slate-400 font-semibold">
                            {new Date(event.occurredAt).toLocaleString()}
                          </span>
                        </div>
                        
                        <p className="text-[11px] text-slate-500 font-medium">
                          {event.description}
                        </p>
                        
                        <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                          Executed by: {event.actor}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (1/3 width) - Intelligence Rail */}
        <div className="space-y-6">
          {/* AI File Summary */}
          <div className="bg-gradient-to-b from-indigo-950 to-slate-900 text-white rounded-xl border border-indigo-900 p-6 space-y-4 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl" />
            
            <div className="flex items-center justify-between pb-2 border-b border-indigo-850 relative z-10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-sm text-white uppercase tracking-wider">AI File Summary</h3>
              </div>
              <button 
                onClick={handleRegenerateAI}
                disabled={aiLoading}
                className="p-1 rounded hover:bg-white/10 text-indigo-400 border border-transparent hover:border-white/10 cursor-pointer"
                title="Regenerate Summary"
              >
                <Clock className={`w-4 h-4 ${aiLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="space-y-3 relative z-10 text-xs">
              {aiLoading ? (
                <div className="py-12 flex justify-center text-slate-400">Regenerating analysis...</div>
              ) : (
                <>
                  <p className="leading-relaxed text-slate-200">{aiSummary}</p>
                  
                  <div className="space-y-1.5 pt-2 border-t border-indigo-850">
                    <span className="text-[9px] font-extrabold uppercase text-indigo-300 tracking-wider">Why Attention Is Needed:</span>
                    <ul className="space-y-1">
                      {aiBullets.map((bullet, idx) => (
                        <li key={idx} className="flex items-center gap-2 text-slate-350">
                          <span className="w-1 h-1 rounded-full bg-indigo-500" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>

            <div className="text-[10px] text-indigo-400/80 pt-2 border-t border-indigo-850 text-center relative z-10">
              AI-generated summary · Human verification required
            </div>
          </div>

          {/* Recommended Next Action */}
          {aiRecommendation && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Sparkles className="w-4.5 h-4.5 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">Recommended Action</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Best Next outreach</span>
                  <span className="text-sm font-bold text-slate-800 block mt-0.5">
                    {aiRecommendation.action}
                  </span>
                </div>
                
                <p className="text-slate-500 leading-normal">{aiRecommendation.reason}</p>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={handleOpenDraft}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                    Preview Follow-up Draft
                  </button>
                  <button
                    onClick={async () => {
                      const repo = getRepository();
                      const actorName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
                      await repo.createTask({
                        fileId,
                        title: `Outreach call: ${borrower.name}`,
                        description: `Execute phone follow-up for missing items blocker.`,
                        assigneeId: "LO-1",
                        assigneeName: "Ethan Brooks",
                        priority: "high",
                        dueAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString()
                      }, actorName);
                      fetchData();
                      alert("Phone outreach task created and assigned.");
                    }}
                    className="w-full py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Create Phone Task
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Compliance Check Audit snapshot */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Compliance Assist Panel</h3>
              <ShieldCheck className="w-4.5 h-4.5 text-slate-500" />
            </div>

            <div className="space-y-3">
              {complianceChecks.map((check) => (
                <div key={check.id} className="flex items-start justify-between gap-3 text-xs border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-800 leading-tight block">{check.name}</span>
                    {check.evidence && check.evidence[0] && (
                      <span className="text-[10px] text-slate-400 leading-relaxed block italic">
                        {check.evidence[0]}
                      </span>
                    )}
                  </div>
                  <span 
                    onClick={() => handleUpdateCheck(check.id, check.status)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border uppercase cursor-pointer ${
                      check.status === 'complete' 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                        : check.status === 'missing' 
                        ? 'bg-red-50 text-red-700 border-red-100' 
                        : 'bg-amber-50 text-amber-700 border-amber-100'
                    }`}
                  >
                    {check.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Change Stage Dialog Modal */}
      {stageModalOpen && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleChangeStage} className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800">Change Mortgage Stage</span>
              <button 
                type="button"
                onClick={() => setStageModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Target Stage</label>
                <select
                  value={targetStage}
                  onChange={(e) => setTargetStage(e.target.value as MortgageStage)}
                  className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="new-lead">New Lead</option>
                  <option value="contacted">Contacted</option>
                  <option value="application-started">Application Started</option>
                  <option value="documents-pending">Documents Pending</option>
                  <option value="processing">Processing</option>
                  <option value="underwriting">Underwriting</option>
                  <option value="conditions">Conditions</option>
                  <option value="approved">Approved</option>
                  <option value="closing">Closing</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Change Description / Auditing Reason</label>
                <textarea
                  rows={3}
                  value={stageReason}
                  onChange={(e) => setStageReason(e.target.value)}
                  placeholder="Explain why this file is moving stages..."
                  className="w-full text-xs text-slate-755 bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
              >
                Confirm Move
              </button>
              <button
                type="button"
                onClick={() => setStageModalOpen(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Task Modal */}
      {taskModalOpen && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateTask} className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800">Add Task Assignment</span>
              <button 
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Task Title</label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Request hazard insurance bind..."
                  className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Assignee</label>
                <select
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="LO-1">Ethan Brooks (Loan Officer)</option>
                  <option value="PR-1">Nina Patel (Processor)</option>
                  <option value="UW-1">Jordan Lee (Underwriter)</option>
                  <option value="B-1028">Maria Rodriguez (Borrower)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  className="w-full text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Description</label>
                <textarea
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Task details and instructions..."
                  className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:bg-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
              >
                Create Task
              </button>
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AI Draft Email Modal */}
      {draftModalOpen && draftContent && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-500" />
                AI-Drafted Communication Follow-up
              </span>
              <button 
                onClick={() => setDraftModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Recipient</span>
                <span className="text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-1 rounded block w-fit">
                  {borrower.name} ({borrower.email})
                </span>
              </div>
              
              {draftContent.subject && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Subject</span>
                  <input
                    type="text"
                    readOnly
                    value={draftContent.subject}
                    className="w-full text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded p-2.5 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Email Body</span>
                <textarea
                  readOnly
                  rows={9}
                  value={draftContent.body}
                  className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded p-3 font-sans focus:outline-none leading-relaxed"
                />
              </div>

              <div className="p-3 bg-indigo-50 border border-indigo-150 rounded-xl text-[10px] text-slate-600 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-indigo-500 mt-0.5 flex-shrink-0" />
                <span>To comply with AI compliance policies, copy the drafted email and paste it to send via your email client. A copy is logged in the file timeline.</span>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(draftContent.body);
                  alert("Draft copied to clipboard!");
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
              >
                Copy Draft
              </button>
              <button
                onClick={() => setDraftModalOpen(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
