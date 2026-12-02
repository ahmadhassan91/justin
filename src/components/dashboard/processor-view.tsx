"use client";

import React, { useState, useEffect } from "react";
import { DashboardData, MortgageFile, Task, DocumentRecord } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { useRouter } from "next/navigation";
import { 
  FileText, 
  AlertTriangle, 
  CheckCircle2, 
  Hourglass, 
  FilePlus,
  Sparkles,
  ArrowRight,
  UserCheck
} from "lucide-react";

interface ProcessorViewProps {
  data: DashboardData;
  refresh: () => void;
}

export default function ProcessorView({ data, refresh }: ProcessorViewProps) {
  const router = useRouter();
  const [procFiles, setProcFiles] = useState<MortgageFile[]>([]);
  const [missingDocs, setMissingDocs] = useState<DocumentRecord[]>([]);
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);

  useEffect(() => {
    const fetchProcessorData = async () => {
      const repo = getRepository();
      
      // Fetch files relevant to Processor (PR-1, Nina Patel) or in processing-like stages
      const allFiles = await repo.getFiles();
      const relevant = allFiles.filter(f => 
        f.processorId === "PR-1" || 
        f.stage === "documents-pending" || 
        f.stage === "processing"
      );
      setProcFiles(relevant);

      // Collect missing documents details
      const detailPromises = relevant.map(f => repo.getFileById(f.id));
      const details = await Promise.all(detailPromises);
      
      const missingList: DocumentRecord[] = [];
      const tasksList: Task[] = [];
      
      details.forEach(d => {
        if (d) {
          d.documents.forEach(doc => {
            if (doc.status === "missing") {
              missingList.push(doc);
            }
          });
          d.tasks.forEach(t => {
            if (t.assigneeId === "PR-1" && t.status !== "completed") {
              tasksList.push(t);
            }
          });
        }
      });

      setMissingDocs(missingList);
      setPendingTasks(tasksList);
    };

    fetchProcessorData();
  }, []);

  const handleCardClick = (fileId: string) => {
    router.push(`/files/${fileId}?role=processor`);
  };

  const handleResolveTask = async (taskId: string) => {
    const repo = getRepository();
    await repo.updateTaskStatus(taskId, "completed", "Nina Patel");
    
    // Reload tasks
    const allFiles = await repo.getFiles();
    const relevant = allFiles.filter(f => f.processorId === "PR-1" || f.stage === "documents-pending" || f.stage === "processing");
    const details = await Promise.all(relevant.map(f => repo.getFileById(f.id)));
    const tasksList: Task[] = [];
    details.forEach(d => {
      if (d) {
        d.tasks.forEach(t => {
          if (t.assigneeId === "PR-1" && t.status !== "completed") {
            tasksList.push(t);
          }
        });
      }
    });
    setPendingTasks(tasksList);
    refresh();
  };

  // KPIs
  const filesInQueueCount = procFiles.length;
  const docsMissingCount = missingDocs.length;
  const tasksOverdueCount = pendingTasks.filter(t => t.status === "overdue").length;
  const readyForUnderwritingCount = procFiles.filter(f => f.completenessPercent >= 90 && f.stage === "processing").length;
  const thirdPartyWaitCount = procFiles.filter(f => f.primaryBlocker?.toLowerCase().includes("title") || f.primaryBlocker?.toLowerCase().includes("appraisal")).length;

  return (
    <div className="space-y-8">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Processing Workspace</h1>
          <p className="text-sm text-slate-500 mt-1">
            Resolve missing documents, update check-lists, and clear handoffs for underwriting.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-lg text-xs font-semibold text-blue-700">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Operations Queue: Active
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Files in Queue</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{filesInQueueCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Missing Documents</span>
          <span className="text-2xl font-extrabold text-amber-600 block mt-2">{docsMissingCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Tasks Overdue</span>
          <span className="text-2xl font-extrabold text-red-600 block mt-2">{tasksOverdueCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Ready for UW</span>
          <span className="text-2xl font-extrabold text-emerald-600 block mt-2">{readyForUnderwritingCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Third Party Waits</span>
          <span className="text-2xl font-extrabold text-slate-800 block mt-2">{thirdPartyWaitCount}</span>
        </div>
      </div>

      {/* AI Blocker Brief Card */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-blue-950 rounded-2xl border border-blue-900/50 shadow-md p-6 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-blue-500/20 text-[10px] font-bold text-blue-300 border border-blue-500/30 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-blue-400" />
              AI Blocker Summary
            </div>
            <p className="text-base md:text-lg font-medium leading-relaxed text-slate-100">
              Most current processing delays are related to missing asset documentation. Four files have all internal tasks complete and are waiting only on borrower responses.
            </p>
            <div className="text-[11px] text-slate-400 italic">
              AI-generated insight · Operations team verifies outreach targets
            </div>
          </div>
          <div className="flex gap-3 min-w-max self-start md:self-auto">
            <button
              onClick={() => router.push(`/pipeline?role=processor&health=stagnant`)}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
            >
              View Stagnant Files
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                alert("Simulated bulk reminders queued: 4 reminders created under borrower file logs.");
              }}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/15 text-slate-200 rounded-lg text-xs font-bold transition border border-white/10 cursor-pointer"
            >
              Create Bulk Follow-ups
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Queue and Missing Docs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Processing Queue Table (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="font-bold text-slate-900 text-base">Processing Queue</h2>
            <span className="text-xs text-slate-400">{filesInQueueCount} Active Files</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="pb-3 pl-2">File</th>
                  <th className="pb-3">Borrower</th>
                  <th className="pb-3">Completeness</th>
                  <th className="pb-3">Days In Stage</th>
                  <th className="pb-3">Priority</th>
                  <th className="pb-3 pr-2">Next Best Action</th>
                </tr>
              </thead>
              <tbody>
                {procFiles.map((file) => (
                  <tr 
                    key={file.id} 
                    onClick={() => handleCardClick(file.id)}
                    className="border-b border-slate-100 hover:bg-slate-50 transition cursor-pointer group"
                  >
                    <td className="py-3.5 pl-2 font-bold text-slate-800 group-hover:text-indigo-600">
                      {file.id}
                    </td>
                    <td className="py-3.5 font-semibold text-slate-600">{file.borrowerName}</td>
                    <td className="py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded bg-slate-100 overflow-hidden border border-slate-200">
                          <div className="h-full bg-blue-500" style={{ width: `${file.completenessPercent}%` }} />
                        </div>
                        <span className="font-bold text-slate-700">{file.completenessPercent}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 font-bold text-slate-800">{file.daysInStage} days</td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        file.health === 'stagnant' 
                          ? 'bg-amber-50 text-amber-700 border border-amber-100'
                          : file.health === 'at-risk'
                          ? 'bg-red-50 text-red-700 border border-red-100'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {file.health}
                      </span>
                    </td>
                    <td className="py-3.5 pr-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
                        {file.nextAction}
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Missing Documents Sidebar (1/3 width) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="font-bold text-slate-900 text-base">Missing Items Matrix</h2>
            <Hourglass className="w-4 h-4 text-amber-500" />
          </div>

          <div className="space-y-4 flex-grow overflow-y-auto">
            {/* Category: Borrower action */}
            <div>
              <h4 className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-2">Borrower Action Needed</h4>
              <div className="space-y-2">
                {missingDocs.slice(0, 3).map((doc, idx) => (
                  <div key={idx} className="p-2 bg-amber-50/40 border border-amber-100 rounded-lg flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-800">{doc.name}</span>
                      <span className="text-[9px] text-slate-400">File ID: {doc.fileId}</span>
                    </div>
                    <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded">
                      Borrower
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Category: Internal action */}
            <div>
              <h4 className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-2">Internal Verification Needed</h4>
              <div className="space-y-2">
                {pendingTasks.slice(0, 2).map((task) => (
                  <div key={task.id} className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between group">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 cursor-pointer" onClick={() => handleCardClick(task.fileId)}>
                        {task.title}
                      </span>
                      <span className="text-[9px] text-slate-400">Due in 2 days</span>
                    </div>
                    <button
                      onClick={() => handleResolveTask(task.id)}
                      className="text-[9px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded border border-indigo-100 cursor-pointer"
                    >
                      Resolve
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
