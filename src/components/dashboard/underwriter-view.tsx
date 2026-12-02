"use client";

import React, { useState, useEffect } from "react";
import { DashboardData, MortgageFile, AIAlert } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { getAIService } from "@/lib/ai/mock-ai-service";
import { useRouter } from "next/navigation";
import { 
  ClipboardCheck, 
  AlertTriangle, 
  RefreshCw, 
  Sparkles, 
  ArrowRight,
  ShieldAlert,
  Loader2,
  FileCheck
} from "lucide-react";

interface UnderwriterViewProps {
  data: DashboardData;
  refresh: () => void;
}

export default function UnderwriterView({ data, refresh }: UnderwriterViewProps) {
  const router = useRouter();
  const [uwFiles, setUwFiles] = useState<MortgageFile[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<AIAlert[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string>("JMB-1041");
  const [fileBrief, setFileBrief] = useState<string>("Loading file summary...");
  const [briefLoading, setBriefLoading] = useState(false);

  useEffect(() => {
    const fetchUWData = async () => {
      const repo = getRepository();
      const allFiles = await repo.getFiles();
      // Filter files under review, conditions, or underwriting stages
      const filtered = allFiles.filter(f => 
        f.stage === "underwriting" || 
        f.stage === "conditions" ||
        f.underwriterId === "UW-1"
      );
      setUwFiles(filtered);

      const alerts = await repo.getAlerts({ status: "open" });
      setActiveAlerts(alerts);
    };

    fetchUWData();
  }, []);

  // Fetch AI file brief when selectedFileId changes
  useEffect(() => {
    const fetchBrief = async () => {
      if (!selectedFileId) return;
      setBriefLoading(true);
      try {
        const aiService = getAIService();
        const brief = await aiService.summarizeFile(selectedFileId);
        setFileBrief(brief.summary);
      } catch (e) {
        setFileBrief("Failed to load AI file brief.");
      } finally {
        setBriefLoading(false);
      }
    };

    fetchBrief();
  }, [selectedFileId]);

  const handleCardClick = (fileId: string) => {
    router.push(`/files/${fileId}?role=underwriter`);
  };

  // KPIs
  const readyForReviewCount = uwFiles.filter(f => f.stage === "underwriting").length;
  const inReviewCount = uwFiles.filter(f => f.health === "needs-attention" && f.stage === "underwriting").length;
  const conditionsOpenCount = uwFiles.reduce((acc, curr) => acc + (curr.openConditionCount || 0), 0);
  const humanReviewFlagsCount = activeAlerts.filter(a => a.type === "human-review").length;
  const changedSinceReviewCount = uwFiles.filter(f => f.id === "JMB-1041").length; // David Chen has a change

  return (
    <div className="space-y-8">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Underwriting Review Queue</h1>
          <p className="text-sm text-slate-500 mt-1">
            Audit underwriting submissions, verify compliance checks, and clear conditional approval status.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 border border-violet-200 rounded-lg text-xs font-semibold text-violet-700">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
            Underwriting Specialist Workspace
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Ready for Review</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{readyForReviewCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">In Active Review</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{inReviewCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Open Conditions</span>
          <span className="text-2xl font-extrabold text-indigo-600 block mt-2">{conditionsOpenCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Human Review Flags</span>
          <span className="text-2xl font-extrabold text-red-600 block mt-2">{humanReviewFlagsCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Changed Since Review</span>
          <span className="text-2xl font-extrabold text-amber-600 block mt-2">{changedSinceReviewCount}</span>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Columns (2/3 width) - Review Queue */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-bold text-slate-900 text-base">Underwriting Submissions</h2>
            <span className="text-xs text-slate-400">{uwFiles.length} files total</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="pb-3 pl-2">File</th>
                  <th className="pb-3">Borrower</th>
                  <th className="pb-3">Loan Type</th>
                  <th className="pb-3">Loan Amount</th>
                  <th className="pb-3">Open Conditions</th>
                  <th className="pb-3">AI Flags</th>
                  <th className="pb-3 pr-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {uwFiles.map((file) => {
                  const hasFlag = activeAlerts.some(a => a.fileId === file.id && a.severity === "high");
                  const isSelected = selectedFileId === file.id;

                  return (
                    <tr 
                      key={file.id} 
                      onClick={() => setSelectedFileId(file.id)}
                      className={`border-b border-slate-100 transition cursor-pointer hover:bg-slate-50 ${isSelected ? 'bg-indigo-50/20 border-l-4 border-l-indigo-600 pl-1' : ''}`}
                    >
                      <td className="py-3.5 pl-2 font-bold text-slate-800">
                        {file.id}
                      </td>
                      <td className="py-3.5 font-semibold text-slate-600">{file.borrowerName}</td>
                      <td className="py-3.5 text-slate-500 font-semibold">{file.loanType}</td>
                      <td className="py-3.5 font-extrabold text-slate-800">${file.loanAmount?.toLocaleString()}</td>
                      <td className="py-3.5 pl-8 font-bold text-slate-700">{file.openConditionCount}</td>
                      <td className="py-3.5">
                        {hasFlag ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">
                            <ShieldAlert className="w-3 h-3 text-red-500" />
                            Action Req.
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">Clear</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-2 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCardClick(file.id);
                          }}
                          className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-50 text-[10px] font-bold transition cursor-pointer"
                        >
                          Review File
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Sidebar: AI File Brief & Inconsistency changes */}
        <div className="space-y-6">
          {/* AI File Brief Panel */}
          <div className="bg-gradient-to-b from-indigo-950 to-slate-900 text-white rounded-xl border border-indigo-900 p-6 space-y-4 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl" />
            
            <div className="flex items-center justify-between pb-2 border-b border-indigo-850 relative z-10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-sm text-white uppercase tracking-wider">AI File Brief</h3>
              </div>
              <span className="text-xs font-bold text-indigo-300">{selectedFileId}</span>
            </div>

            <div className="space-y-4 relative z-10 flex-grow">
              {briefLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
                </div>
              ) : (
                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  {fileBrief}
                </p>
              )}
            </div>

            <div className="text-[10px] text-indigo-400/80 pt-2 border-t border-indigo-850 text-center relative z-10">
              AI-generated summary · Human verification required
            </div>
          </div>

          {/* Underwriting File Change Summary (David Chen Specific Flag showcase) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3 flex items-center justify-between">
              <span>File Change Verification</span>
              <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-bold border border-amber-100 uppercase">
                1 Flagged
              </span>
            </h3>

            <div className="space-y-3">
              <div className="p-3 bg-amber-50/20 border border-amber-100 rounded-xl space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-xs font-bold text-slate-800">David Chen (JMB-1041)</span>
                  <span className="text-[10px] text-slate-400">Jumbo loan</span>
                </div>
                
                <ul className="space-y-1 text-[11px] text-slate-600">
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-slate-400" />
                    New income tax return document added.
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-slate-400" />
                    Verified tax income is $210,000.
                  </li>
                  <li className="flex items-center gap-2 text-red-600 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    Application lists estimated income as $180,000.
                  </li>
                </ul>

                <button
                  onClick={() => handleCardClick("JMB-1041")}
                  className="w-full py-1.5 bg-slate-900 hover:bg-slate-850 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
                >
                  Audit Discrepancy
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
