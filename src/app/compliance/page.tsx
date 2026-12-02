"use client";

import React, { useState, useEffect } from "react";
import { useRole } from "@/context/RoleContext";
import { MortgageFileDetail, ComplianceCheck, ComplianceCheckStatus } from "@/types/domain";
import { getRepository, ComplianceQueueItem } from "@/lib/data/repository";
import { useRouter } from "next/navigation";
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  HelpCircle,
  Clock,
  User,
  Sparkles,
  ArrowRight,
  Info
} from "lucide-react";

export default function ComplianceAssistPage() {
  const router = useRouter();
  const { role } = useRole();

  const [queue, setQueue] = useState<ComplianceQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFileId, setSelectedFileId] = useState<string>("JMB-1028");
  const [selectedDetail, setSelectedDetail] = useState<MortgageFileDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const repo = getRepository();
      const q = await repo.getComplianceQueue();
      setQueue(q);
      
      // select first item if present and none selected
      if (q.length > 0 && !selectedFileId) {
        setSelectedFileId(q[0].fileId);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  // Fetch file detail when selectedFileId changes
  useEffect(() => {
    const fetchDetail = async () => {
      if (!selectedFileId) return;
      setDetailLoading(true);
      try {
        const repo = getRepository();
        const detailRes = await repo.getFileById(selectedFileId);
        setSelectedDetail(detailRes);
      } catch (e) {
        console.error(e);
      } finally {
        setDetailLoading(false);
      }
    };
    fetchDetail();
  }, [selectedFileId]);

  const handleUpdateCheckStatus = async (checkId: string, status: ComplianceCheckStatus) => {
    if (!selectedFileId) return;
    try {
      const repo = getRepository();
      const reviewerName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      await repo.updateComplianceCheck(selectedFileId, checkId, status, reviewerName);
      
      // Refresh detail and queue
      const detailRes = await repo.getFileById(selectedFileId);
      setSelectedDetail(detailRes);
      
      const q = await repo.getComplianceQueue();
      setQueue(q);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestInformation = async () => {
    if (!selectedFileId || !selectedDetail) return;
    try {
      const repo = getRepository();
      const reviewerName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      // Create request information task
      await repo.createTask({
        fileId: selectedFileId,
        title: "Reconcile compliance information request",
        description: "Clarify document validation errors highlighted in compliance review panel.",
        assigneeId: "LO-1",
        assigneeName: "Ethan Brooks",
        priority: "high",
        dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      }, reviewerName);

      // Refresh detail
      const detailRes = await repo.getFileById(selectedFileId);
      setSelectedDetail(detailRes);
      alert("Information request task dispatched to Loan Officer.");
    } catch (e) {
      console.error(e);
    }
  };

  const handleResolveFlags = async () => {
    if (!selectedFileId || !selectedDetail) return;
    try {
      const repo = getRepository();
      const reviewerName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      // Update all needs-review compliance checks to complete
      const checksToUpdate = selectedDetail.complianceChecks.filter(cc => cc.status === "needs-review" || cc.status === "missing");
      
      for (const check of checksToUpdate) {
        await repo.updateComplianceCheck(selectedFileId, check.id, "complete", reviewerName);
      }

      // Refresh
      const detailRes = await repo.getFileById(selectedFileId);
      setSelectedDetail(detailRes);
      const q = await repo.getComplianceQueue();
      setQueue(q);
      alert("All compliance checks resolved successfully.");
    } catch (e) {
      console.error(e);
    }
  };

  // Filter queue by active role
  const filteredQueue = queue.filter((item) => {
    if (role === "loan-officer") {
      const loFiles = ["JMB-1028", "JMB-1055", "JMB-1063", "JMB-1078", "JMB-1090", "JMB-1095"];
      return loFiles.includes(item.fileId);
    }
    if (role === "processor") {
      return item.stage === "documents-pending" || item.stage === "processing";
    }
    if (role === "underwriter") {
      return item.stage === "underwriting" || item.stage === "conditions";
    }
    return true;
  });

  // KPIs
  const filesAwaitingReviewCount = filteredQueue.length;
  const checklistIncompleteCount = filteredQueue.filter(q => q.checklistCompletion < q.checklistTotal).length;
  const humanReviewFlagsCount = filteredQueue.reduce((acc, curr) => acc + curr.openFlagCount, 0);

  return (
    <div className="space-y-6">
      {/* Safety Persistent Warning */}
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 font-semibold flex items-center gap-2">
        <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <span>
          Compliance Assist Warning: AI-assisted review only. This POC does not execute autonomous lending, legal, underwriting, or compliance decisions. All updates require human verification.
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">Compliance Assist</h1>
          <p className="text-sm text-slate-500 mt-1">
            Surface missing file disclosure packages, check asset discrepancies, and perform pre-underwriting compliance validation.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-700">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
          Regulatory Auditing Mode
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Files Awaiting Review</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{filesAwaitingReviewCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Checklists Incomplete</span>
          <span className="text-2xl font-extrabold text-amber-650 block mt-2">{checklistIncompleteCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Active Open Flags</span>
          <span className="text-2xl font-extrabold text-red-600 block mt-2">{humanReviewFlagsCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Audited Today</span>
          <span className="text-2xl font-extrabold text-emerald-600 block mt-2">4 files</span>
        </div>
      </div>

      {/* Main Grid: Queue on left, review panel on right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Review Queue (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-3">Active Auditing Queue</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px] pb-2">
                  <th className="pb-3 pl-2">File</th>
                  <th className="pb-3">Borrower</th>
                  <th className="pb-3">Stage</th>
                  <th className="pb-3">Checklist Progress</th>
                  <th className="pb-3">Open Flags</th>
                  <th className="pb-3">Assigned Auditor</th>
                  <th className="pb-3 pr-2 text-right">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-6 text-slate-450">Loading queue...</td>
                  </tr>
                ) : filteredQueue.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-6 text-slate-450">No files in compliance queue.</td>
                  </tr>
                ) : (
                  filteredQueue.map((item) => {
                    const isSelected = selectedFileId === item.fileId;
                    
                    return (
                      <tr 
                        key={item.fileId} 
                        onClick={() => setSelectedFileId(item.fileId)}
                        className={`border-b border-slate-100 hover:bg-slate-50 transition cursor-pointer ${
                          isSelected ? 'bg-indigo-50/20 border-l-4 border-l-indigo-650 pl-1' : ''
                        }`}
                      >
                        <td className="py-3.5 pl-2 font-bold text-slate-800">{item.fileId}</td>
                        <td className="py-3.5 font-semibold text-slate-600">{item.borrowerName}</td>
                        <td className="py-3.5 capitalize text-slate-500 font-medium">{item.stage.replace("-", " ")}</td>
                        <td className="py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700">
                              {item.checklistCompletion} / {item.checklistTotal}
                            </span>
                            <span className="text-[10px] text-slate-400">({Math.round((item.checklistCompletion / item.checklistTotal)*100)}%)</span>
                          </div>
                        </td>
                        <td className="py-3.5">
                          {item.openFlagCount > 0 ? (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-red-50 border border-red-100 text-red-700">
                              {item.openFlagCount} Flagged
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400">Clear</span>
                          )}
                        </td>
                        <td className="py-3.5 text-slate-500 font-semibold">{item.reviewerName || "Unassigned"}</td>
                        <td className="py-3.5 pr-2 text-right text-slate-400 font-medium">
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Compliance Checklist Panel (1/3 width) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Review Checklist</h3>
              <span className="text-xs font-bold text-slate-400">{selectedFileId}</span>
            </div>

            {detailLoading ? (
              <div className="text-center py-12 text-slate-400">Loading checklist details...</div>
            ) : !selectedDetail ? (
              <div className="text-center py-12 text-slate-400">Select a file from queue to audit.</div>
            ) : (
              <div className="space-y-4">
                {/* File Readiness Checklist */}
                <div className="space-y-2 max-h-[42vh] overflow-y-auto pr-0.5">
                  <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Readiness checks:</span>
                  {selectedDetail.complianceChecks.map((check) => {
                    const statusIcons = {
                      complete: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
                      missing: <XCircle className="w-4 h-4 text-red-500" />,
                      "needs-review": <AlertTriangle className="w-4 h-4 text-amber-500" />,
                      "not-applicable": <HelpCircle className="w-4 h-4 text-slate-400" />
                    };

                    return (
                      <div 
                        key={check.id} 
                        className="p-2.5 bg-slate-50 hover:bg-slate-100/50 border border-slate-200 rounded-lg flex items-start justify-between gap-3 transition cursor-pointer"
                        onClick={() => {
                          const nextStatus: Record<ComplianceCheckStatus, ComplianceCheckStatus> = {
                            complete: "needs-review",
                            "needs-review": "complete",
                            missing: "complete",
                            "not-applicable": "complete"
                          };
                          handleUpdateCheckStatus(check.id, nextStatus[check.status]);
                        }}
                      >
                        <div className="flex items-start gap-2">
                          <div className="mt-0.5">{statusIcons[check.status]}</div>
                          <div className="space-y-0.5">
                            <span className="text-xs font-bold text-slate-800 block leading-tight">{check.name}</span>
                            <p className="text-[10px] text-slate-400 leading-normal">{check.description}</p>
                            {check.evidence && check.evidence[0] && (
                              <p className="text-[9px] text-slate-500 font-semibold bg-white px-1.5 py-0.5 rounded border border-slate-100 mt-1 block">
                                Evidence: {check.evidence[0]}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* AI findings */}
                <div className="p-3 bg-indigo-950 text-white rounded-xl border border-indigo-900 space-y-1.5 relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-20 h-20 bg-indigo-500/10 rounded-full blur-xl" />
                  <div className="flex items-center gap-1.5 text-indigo-300 relative z-10">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-extrabold uppercase tracking-wider">AI-Assisted Findings</span>
                  </div>
                  
                  {selectedFileId === "JMB-1028" ? (
                    <p className="text-[11px] text-slate-200 leading-relaxed font-medium relative z-10">
                      The asset documentation group is incomplete because the requested bank statements are not present.
                    </p>
                  ) : selectedFileId === "JMB-1041" ? (
                    <p className="text-[11px] text-slate-200 leading-relaxed font-medium relative z-10">
                      A newly recorded value differs from earlier file information. IRS transcript records $210,000, while application records $180,000. Review source documents.
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-350 leading-relaxed relative z-10">
                      Checklist evaluation: all matching documents match the application values. Ready for human compliance check.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Action buttons */}
          {selectedDetail && (
            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 mt-4">
              <button
                onClick={handleResolveFlags}
                className="py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm text-center cursor-pointer"
              >
                Resolve Checks
              </button>
              <button
                onClick={handleRequestInformation}
                className="py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition text-center cursor-pointer"
              >
                Request Info
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
