"use client";

import React, { useState, useEffect } from "react";
import { DashboardData, MortgageFile, Task } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { getAIService } from "@/lib/ai/mock-ai-service";
import { useRouter } from "next/navigation";
import { 
  CheckCircle2, 
  Clock, 
  Mail, 
  Phone, 
  MessageSquare,
  Sparkles, 
  ArrowRight,
  Plus,
  AlertCircle
} from "lucide-react";

interface LoanOfficerViewProps {
  data: DashboardData;
  refresh: () => void;
}

export default function LoanOfficerView({ data, refresh }: LoanOfficerViewProps) {
  const router = useRouter();
  const [loFiles, setLoFiles] = useState<MortgageFile[]>([]);
  const [loTasks, setLoTasks] = useState<Task[]>([]);
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [selectedDraft, setSelectedDraft] = useState<{ subject?: string; body: string; borrowerName: string } | null>(null);

  useEffect(() => {
    const fetchLOData = async () => {
      const repo = getRepository();
      // Load files owned by LO-1 (Ethan Brooks)
      const files = await repo.getFiles({ ownerId: "LO-1" });
      setLoFiles(files);

      // Load tasks assigned to LO-1
      const allFiles = await repo.getFiles();
      const fileIds = allFiles.map(f => f.id);
      const detailPromises = fileIds.map(id => repo.getFileById(id));
      const details = await Promise.all(detailPromises);
      
      const loTasksList: Task[] = [];
      details.forEach(d => {
        if (d) {
          d.tasks.forEach(t => {
            if (t.assigneeId === "LO-1" && t.status !== "completed") {
              loTasksList.push(t);
            }
          });
        }
      });
      setLoTasks(loTasksList);
    };

    fetchLOData();
  }, []);

  const handlePreviewDraft = async (fileId: string, borrowerName: string) => {
    const aiService = getAIService();
    const draft = await aiService.draftFollowUp({ fileId, channel: "email" });
    setSelectedDraft({
      subject: draft.subject,
      body: draft.body,
      borrowerName
    });
    setDraftModalOpen(true);
  };

  const handleResolveTask = async (taskId: string) => {
    const repo = getRepository();
    await repo.updateTaskStatus(taskId, "completed", "Ethan Brooks");
    // Reload tasks
    const allFiles = await repo.getFiles();
    const details = await Promise.all(allFiles.map(f => repo.getFileById(f.id)));
    const loTasksList: Task[] = [];
    details.forEach(d => {
      if (d) {
        d.tasks.forEach(t => {
          if (t.assigneeId === "LO-1" && t.status !== "completed") {
            loTasksList.push(t);
          }
        });
      }
    });
    setLoTasks(loTasksList);
    refresh();
  };

  const handleCardClick = (fileId: string) => {
    router.push(`/files/${fileId}?role=loan-officer`);
  };

  // Filter KPI states
  const activeFilesCount = loFiles.length;
  const followUpsCount = loTasks.length;
  const inProgressCount = loFiles.filter(f => f.stage === "application-started" || f.stage === "documents-pending").length;
  const waitingOnBorrowerCount = loFiles.filter(f => f.health === "stagnant" || f.primaryBlocker?.includes("missing") || f.primaryBlocker?.includes("outstanding")).length;
  const atRiskCount = loFiles.filter(f => f.health === "at-risk").length;

  return (
    <div className="space-y-8">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Borrower Pipeline</h1>
          <p className="text-sm text-slate-500 mt-1">
            Prioritize borrower conversations, outstanding application disclosures, and next outreach actions.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Active LO Workspace
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">My Active Files</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{activeFilesCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Outreach Due Today</span>
          <span className="text-2xl font-extrabold text-indigo-600 block mt-2">{followUpsCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Started Apps</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{inProgressCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Waiting on Borrower</span>
          <span className="text-2xl font-extrabold text-amber-600 block mt-2">{waitingOnBorrowerCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">At Risk Relationships</span>
          <span className="text-2xl font-extrabold text-red-600 block mt-2">{atRiskCount}</span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3 width) - Priorities and Waiting */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Priorities */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-4 mb-4 flex items-center justify-between">
              <span>Today&apos;s Priority Tasks</span>
              <span className="text-xs font-bold text-slate-400">{loTasks.length} Pending</span>
            </h2>

            {loTasks.length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="text-sm font-semibold">All outreach complete!</p>
                <p className="text-xs">No active tasks are registered for today.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {loTasks.map((task) => (
                  <div key={task.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-start justify-between gap-4 group">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800 group-hover:text-indigo-600 cursor-pointer" onClick={() => handleCardClick(task.fileId)}>
                          {task.title}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                          task.priority === 'urgent' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {task.priority}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">{task.description}</p>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                        <span className="font-semibold text-slate-500">File ID: {task.fileId}</span>
                        <span>•</span>
                        <span>Due: {new Date(task.dueAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleResolveTask(task.id)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Complete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Waiting on Borrower */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-4 mb-4">
              Waiting on Borrower Documentation
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px] pb-2">
                    <th className="pb-3 pl-2">Borrower</th>
                    <th className="pb-3">Outstanding Item</th>
                    <th className="pb-3">Days Waiting</th>
                    <th className="pb-3">Stage</th>
                    <th className="pb-3 pr-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loFiles.filter(f => f.health === "stagnant" || f.health === "needs-attention" || f.stage === "documents-pending").map((file) => (
                    <tr key={file.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                      <td className="py-3 pl-2 font-bold text-slate-800 cursor-pointer hover:text-indigo-600" onClick={() => handleCardClick(file.id)}>
                        {file.borrowerName}
                      </td>
                      <td className="py-3 text-slate-600 font-medium">{file.primaryBlocker || "Asset verification"}</td>
                      <td className="py-3 text-slate-600 font-semibold">{file.daysInStage} days</td>
                      <td className="py-3 text-slate-500 capitalize">{file.stage.replace("-", " ")}</td>
                      <td className="py-3 pr-2 text-right">
                        <button
                          onClick={() => handlePreviewDraft(file.id, file.borrowerName)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-50 border border-indigo-100 text-indigo-700 hover:bg-indigo-100/50 text-[10px] font-bold cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3 text-indigo-500" />
                          AI Email Draft
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column (1/3 width) - AI Assistant Panel & Mini Pipeline */}
        <div className="space-y-6">
          {/* AI Follow-up Assistant Panel */}
          <div className="bg-gradient-to-b from-indigo-950 to-slate-900 text-white rounded-xl border border-indigo-900 shadow-sm p-6 space-y-4 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl" />
            
            <div className="flex items-center gap-2 pb-2 border-b border-indigo-800/40 relative z-10">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <h3 className="font-bold text-sm text-white uppercase tracking-wider">AI Follow-up Assistant</h3>
            </div>

            <div className="space-y-4 relative z-10">
              <div className="p-3 bg-white/5 rounded-lg border border-white/10 space-y-1">
                <span className="text-[10px] uppercase font-bold text-indigo-300">Maria Rodriguez (JMB-1028)</span>
                <p className="text-xs font-bold text-slate-200">Bank statements outstanding · 6 days</p>
                <div className="bg-slate-950/40 p-2.5 rounded text-[11px] text-slate-300 font-mono mt-2 leading-relaxed border border-white/5">
                  &quot;Hi Maria, I wanted to check in regarding the bank statements needed to continue moving your mortgage file forward...&quot;
                </div>
                <div className="mt-3 flex gap-2">
                  <button 
                    onClick={() => handlePreviewDraft("JMB-1028", "Maria Rodriguez")}
                    className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded text-[10px] font-bold text-white transition cursor-pointer"
                  >
                    Preview Draft
                  </button>
                  <button 
                    onClick={async () => {
                      const repo = getRepository();
                      await repo.createTask({
                        fileId: "JMB-1028",
                        title: "Perform outreach call: Maria Rodriguez",
                        description: "Call borrower Maria Rodriguez to reconcile missing assets documentation blocker.",
                        assigneeId: "LO-1",
                        assigneeName: "Ethan Brooks",
                        priority: "high",
                        dueAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
                      }, "Ethan Brooks");
                      alert("Follow-up task created successfully!");
                      window.location.reload();
                    }}
                    className="px-2.5 py-1.5 bg-white/10 hover:bg-white/15 border border-white/10 rounded text-[10px] font-bold text-slate-200 transition cursor-pointer"
                  >
                    Create Task
                  </button>
                </div>
              </div>

              <div className="p-3 bg-white/5 rounded-lg border border-white/10 opacity-70">
                <span className="text-[10px] uppercase font-bold text-slate-400">Noah Williams (JMB-1072)</span>
                <p className="text-xs font-semibold text-slate-300">Income document missing · 5 days</p>
              </div>

              <div className="p-3 bg-white/5 rounded-lg border border-white/10 opacity-70">
                <span className="text-[10px] uppercase font-bold text-slate-400">Mia Davis (JMB-1087)</span>
                <p className="text-xs font-semibold text-slate-300">Disclosures outstanding · 4 days</p>
              </div>
            </div>
            
            <div className="text-[10px] text-indigo-400/80 pt-2 border-t border-indigo-800/40 text-center">
              AI-generated suggestions · Human verification required
            </div>
          </div>

          {/* My Pipeline Stage Overview */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
            <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3 mb-3">
              My Active Pipeline Stages
            </h3>
            <div className="space-y-2 flex-grow overflow-y-auto">
              {["new-lead", "contacted", "application-started", "documents-pending", "processing", "underwriting", "conditions", "approved", "closing"].map((stage) => {
                const count = loFiles.filter(f => f.stage === stage).length;
                if (count === 0) return null;
                
                return (
                  <div 
                    key={stage} 
                    onClick={() => router.push(`/pipeline?role=loan-officer&stage=${stage}`)}
                    className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg transition border border-transparent hover:border-slate-100 cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-700 capitalize">
                      {stage.replace("-", " ")}
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {count} files
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* AI Draft Email Modal */}
      {draftModalOpen && selectedDraft && (
        <div className="fixed inset-0 bg-slate-950/55 z-50 flex items-center justify-center p-4">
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
                  {selectedDraft.borrowerName}
                </span>
              </div>
              
              {selectedDraft.subject && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Subject</span>
                  <input
                    type="text"
                    readOnly
                    value={selectedDraft.subject}
                    className="w-full text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded p-2.5 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Email Body</span>
                <textarea
                  readOnly
                  rows={9}
                  value={selectedDraft.body}
                  className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded p-3 font-sans focus:outline-none leading-relaxed"
                />
              </div>

              <div className="text-[10px] text-slate-400 italic flex items-start gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                <span>This template is for review. In accordance with safety policies, please copy the text to your email provider to send. No automatic emails will be sent.</span>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(selectedDraft.body);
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
