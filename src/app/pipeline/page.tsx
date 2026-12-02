"use client";

import React, { useState, useEffect } from "react";
import { useRole } from "@/context/RoleContext";
import { MortgageFile, MortgageStage, FileHealth } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  Search, 
  Filter, 
  LayoutGrid, 
  Table as TableIcon,
  ChevronRight,
  User,
  Clock,
  Sparkles,
  ArrowRightLeft,
  X,
  Plus
} from "lucide-react";

const STAGES: { key: MortgageStage; label: string }[] = [
  { key: "application-started", label: "Application Started" },
  { key: "documents-pending", label: "Documents Pending" },
  { key: "processing", label: "Processing" },
  { key: "underwriting", label: "Underwriting" },
  { key: "conditions", label: "Conditions" },
  { key: "approved", label: "Approved" },
  { key: "closing", label: "Closing" },
];

export default function PipelinePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { role } = useRole();

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [selectedHealth, setSelectedHealth] = useState<string>("all");
  const [selectedOwner, setSelectedOwner] = useState<string>("all");
  const [selectedLoanType, setSelectedLoanType] = useState<string>("all");

  const [viewMode, setViewMode] = useState<"board" | "table">("board");
  const [files, setFiles] = useState<MortgageFile[]>([]);
  const [loading, setLoading] = useState(true);

  // Stage change modal state
  const [selectedFileForMove, setSelectedFileForMove] = useState<MortgageFile | null>(null);
  const [targetStage, setTargetStage] = useState<MortgageStage | null>(null);
  const [moveReason, setMoveReason] = useState("");

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const repo = getRepository();
      const allFiles = await repo.getFiles();
      setFiles(allFiles);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  // Sync health filter if passed in URL query param
  useEffect(() => {
    const healthParam = searchParams.get("health");
    if (healthParam) {
      setSelectedHealth(healthParam);
    }
    const stageParam = searchParams.get("stage");
    if (stageParam) {
      setSelectedStage(stageParam);
    }
  }, [searchParams]);

  // Sync default filters based on active user role
  useEffect(() => {
    if (role === "loan-officer") {
      setSelectedOwner("Ethan Brooks");
      setSelectedStage("all");
      setSelectedHealth("all");
    } else if (role === "processor") {
      setSelectedOwner("all");
      setSelectedStage("processing");
      setSelectedHealth("all");
    } else if (role === "underwriter") {
      setSelectedOwner("all");
      setSelectedStage("underwriting");
      setSelectedHealth("all");
    } else {
      setSelectedOwner("all");
      setSelectedStage("all");
      setSelectedHealth("all");
    }
  }, [role]);

  // Set Saved Views
  const applySavedView = (view: string) => {
    if (view === "all") {
      setSelectedStage("all");
      setSelectedHealth("all");
      setSelectedOwner("all");
      setSelectedLoanType("all");
    } else if (view === "my-files") {
      setSelectedOwner("Ethan Brooks"); // mock LO-1 Ethan Brooks
      setSelectedStage("all");
      setSelectedHealth("all");
    } else if (view === "at-risk") {
      setSelectedHealth("at-risk");
      setSelectedStage("all");
    } else if (view === "stagnant") {
      setSelectedHealth("stagnant");
      setSelectedStage("all");
    } else if (view === "waiting") {
      setSelectedStage("documents-pending");
      setSelectedHealth("all");
    } else if (view === "ready-review") {
      setSelectedStage("underwriting");
      setSelectedHealth("all");
    }
  };

  const handleCardClick = (fileId: string) => {
    router.push(`/files/${fileId}?role=${role}`);
  };

  // Drag and drop or stage confirmation move
  const initiateStageMove = (file: MortgageFile, stage: MortgageStage) => {
    if (file.stage === stage) return;
    setSelectedFileForMove(file);
    setTargetStage(stage);
    setMoveReason("");
  };

  const confirmStageMove = async () => {
    if (!selectedFileForMove || !targetStage) return;
    try {
      const repo = getRepository();
      
      const actorName = role === "management" ? "Sarah Jenkins" : role === "loan-officer" ? "Ethan Brooks" : role === "processor" ? "Nina Patel" : "Jordan Lee";
      
      await repo.updateFileStage(
        selectedFileForMove.id, 
        targetStage, 
        moveReason,
        actorName
      );
      
      // Close modal
      setSelectedFileForMove(null);
      setTargetStage(null);
      setMoveReason("");
      
      // Refresh list
      await fetchFiles();
      alert(`Successfully moved file to ${targetStage.replace("-", " ")}`);
    } catch (e) {
      console.error(e);
      alert("Failed to update stage");
    }
  };

  // Filtered files
  const filteredFiles = files.filter((file) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        file.borrowerName.toLowerCase().includes(q) ||
        file.id.toLowerCase().includes(q) ||
        file.propertyCity.toLowerCase().includes(q);
      if (!matchesSearch) return false;
    }

    if (selectedStage !== "all" && file.stage !== selectedStage) {
      return false;
    }

    if (selectedHealth !== "all" && file.health !== selectedHealth) {
      return false;
    }

    if (selectedOwner !== "all" && file.ownerName !== selectedOwner) {
      return false;
    }

    if (selectedLoanType !== "all" && file.loanType.toLowerCase() !== selectedLoanType.toLowerCase()) {
      return false;
    }

    return true;
  });

  const getStageStats = (stageKey: MortgageStage) => {
    const stageFiles = filteredFiles.filter((f) => f.stage === stageKey);
    const totalVolume = stageFiles.reduce((acc, curr) => acc + (curr.loanAmount || 0), 0);
    return {
      count: stageFiles.length,
      volume: totalVolume,
    };
  };

  const formatCurrency = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    return `$${(val / 1000).toFixed(0)}k`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Mortgage Pipeline</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track files across underwriting checkpoints, manage cycle bottlenecks, and verify compliance events.
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-sm self-start md:self-auto">
          <button
            onClick={() => setViewMode("board")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
              viewMode === "board" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Board
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
              viewMode === "table" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            Table
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search borrower or ID..."
              className="pl-9 pr-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Stage filter */}
          <select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="px-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="all">All Stages</option>
            {STAGES.map(s => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>

          {/* Health filter */}
          <select
            value={selectedHealth}
            onChange={(e) => setSelectedHealth(e.target.value)}
            className="px-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="all">All Health states</option>
            <option value="on-track">On Track</option>
            <option value="needs-attention">Needs Attention</option>
            <option value="at-risk">At Risk</option>
            <option value="stagnant">Stagnant</option>
          </select>

          {/* Owner filter */}
          <select
            value={selectedOwner}
            onChange={(e) => setSelectedOwner(e.target.value)}
            className="px-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="all">All Owners</option>
            <option value="Ethan Brooks">Ethan Brooks</option>
            <option value="Sarah Miller">Sarah Miller</option>
            <option value="Robert Green">Robert Green</option>
          </select>

          {/* Loan type filter */}
          <select
            value={selectedLoanType}
            onChange={(e) => setSelectedLoanType(e.target.value)}
            className="px-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="all">All Loan Types</option>
            <option value="conventional">Conventional</option>
            <option value="jumbo">Jumbo</option>
            <option value="fha">FHA</option>
            <option value="va">VA</option>
          </select>
        </div>

        {/* Saved Views Chips */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Quick Filters:</span>
          <button onClick={() => applySavedView("all")} className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 text-[10px] font-bold transition border border-slate-200 cursor-pointer">All Active</button>
          <button onClick={() => applySavedView("my-files")} className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100/50 rounded-full text-emerald-700 text-[10px] font-bold transition border border-emerald-100 cursor-pointer">My Files</button>
          <button onClick={() => applySavedView("at-risk")} className="px-2.5 py-1 bg-red-50 hover:bg-red-100/50 rounded-full text-red-700 text-[10px] font-bold transition border border-red-100 cursor-pointer">At Risk</button>
          <button onClick={() => applySavedView("stagnant")} className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100/50 rounded-full text-amber-700 text-[10px] font-bold transition border border-amber-100 cursor-pointer">Stagnant</button>
          <button onClick={() => applySavedView("waiting")} className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100/50 rounded-full text-indigo-700 text-[10px] font-bold transition border border-indigo-100 cursor-pointer">Waiting on Borrower</button>
          <button onClick={() => applySavedView("ready-review")} className="px-2.5 py-1 bg-violet-50 hover:bg-violet-100/50 rounded-full text-violet-700 text-[10px] font-bold transition border border-violet-100 cursor-pointer">Ready for Review</button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-400">Loading pipeline board...</div>
      ) : viewMode === "board" ? (
        /* Board view (Kanban columns scrollable) */
        <div className="flex gap-4 overflow-x-auto pb-4 items-start min-h-[60vh] max-w-full">
          {STAGES.map((stage) => {
            const stats = getStageStats(stage.key);
            const stageFiles = filteredFiles.filter((f) => f.stage === stage.key);
            
            return (
              <div 
                key={stage.key} 
                className="w-72 bg-slate-100 border border-slate-200 rounded-xl flex-shrink-0 p-3 space-y-3"
              >
                {/* Column header */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-slate-800 tracking-tight leading-none">{stage.label}</span>
                    <span className="bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-extrabold">{stats.count}</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">{formatCurrency(stats.volume)}</span>
                </div>

                {/* Cards Container */}
                <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-0.5">
                  {stageFiles.length === 0 ? (
                    <div className="text-center py-6 text-[10px] text-slate-400 font-semibold border border-dashed border-slate-300 rounded-lg">
                      No files in stage
                    </div>
                  ) : (
                    stageFiles.map((file) => {
                      const healthStyles = {
                        "on-track": "bg-emerald-50 text-emerald-700 border-emerald-100",
                        "needs-attention": "bg-amber-50 text-amber-700 border-amber-100",
                        "at-risk": "bg-red-50 text-red-700 border-red-100",
                        stagnant: "bg-amber-50 text-amber-700 border-amber-200 font-bold border-dashed"
                      };

                      return (
                        <div
                          key={file.id}
                          className={`p-3 bg-white border rounded-xl shadow-sm hover:shadow-md transition-all space-y-3 cursor-pointer group ${
                            file.health === 'stagnant' ? 'border-amber-400 bg-amber-50/10' : file.health === 'at-risk' ? 'border-red-300' : 'border-slate-200'
                          }`}
                          onClick={() => handleCardClick(file.id)}
                        >
                          <div className="space-y-1">
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-xs text-slate-800 group-hover:text-indigo-600 truncate max-w-[150px]">
                                {file.borrowerName}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${healthStyles[file.health]}`}>
                                {file.health}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-semibold uppercase">{file.id}</span>
                          </div>

                          <div className="flex items-baseline justify-between text-[11px] font-semibold text-slate-600">
                            <span>${file.loanAmount?.toLocaleString()}</span>
                            <span>{file.loanType}</span>
                          </div>

                          <div className="border-t border-slate-100 pt-2 flex items-center justify-between text-[10px] text-slate-400">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {file.ownerName.split(" ")[0]}
                            </span>
                            <span className="flex items-center gap-1 font-bold text-slate-700">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {file.daysInStage} days
                            </span>
                          </div>

                          {file.primaryBlocker && (
                            <div className="bg-slate-50 border border-slate-100 rounded p-1.5 text-[9px] text-slate-500 leading-snug">
                              <span className="font-bold text-[9px] block text-slate-600">Blocker:</span>
                              {file.primaryBlocker}
                            </div>
                          )}

                          {/* Quick stage move control trigger */}
                          <div className="flex justify-end pt-1 border-t border-slate-50 group-hover:block hidden">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                // Move to next stage logically
                                const idx = STAGES.findIndex(s => s.key === file.stage);
                                if (idx !== -1 && idx < STAGES.length - 1) {
                                  initiateStageMove(file, STAGES[idx + 1].key);
                                }
                              }}
                              className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer"
                            >
                              Push Stage
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table view */
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="pb-3 pl-2">File ID</th>
                  <th className="pb-3">Borrower</th>
                  <th className="pb-3">Stage</th>
                  <th className="pb-3">Health</th>
                  <th className="pb-3">Loan Type</th>
                  <th className="pb-3">Loan Amount</th>
                  <th className="pb-3">Assigned Owner</th>
                  <th className="pb-3">Days In Stage</th>
                  <th className="pb-3 pr-2">Next Best Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredFiles.map((file) => (
                  <tr 
                    key={file.id} 
                    onClick={() => handleCardClick(file.id)}
                    className="border-b border-slate-100 hover:bg-slate-50 transition cursor-pointer group"
                  >
                    <td className="py-3.5 pl-2 font-bold text-slate-800 group-hover:text-indigo-600">{file.id}</td>
                    <td className="py-3.5 font-semibold text-slate-650">{file.borrowerName}</td>
                    <td className="py-3.5 capitalize text-slate-600 font-medium">{file.stage.replace("-", " ")}</td>
                    <td className="py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        file.health === 'on-track' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                        file.health === 'needs-attention' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        file.health === 'at-risk' ? 'bg-red-50 text-red-700 border border-red-100' :
                        'bg-amber-50 text-amber-700 border border-amber-200 font-bold'
                      }`}>
                        {file.health}
                      </span>
                    </td>
                    <td className="py-3.5 text-slate-500 font-semibold">{file.loanType}</td>
                    <td className="py-3.5 font-bold text-slate-800">${file.loanAmount?.toLocaleString()}</td>
                    <td className="py-3.5 text-slate-600">{file.ownerName}</td>
                    <td className="py-3.5 pl-4 font-bold text-slate-700">{file.daysInStage} days</td>
                    <td className="py-3.5 pr-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600">
                        {file.nextAction}
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage Move Confirmation Modal */}
      {selectedFileForMove && targetStage && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <ArrowRightLeft className="w-4 h-4 text-indigo-500" />
                Confirm Regulated Stage Move
              </span>
              <button 
                onClick={() => setSelectedFileForMove(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                You are updating the operational stage of mortgage file <span className="font-bold text-slate-800">{selectedFileForMove.id} ({selectedFileForMove.borrowerName})</span>. This action is registered in the audit history logs.
              </p>

              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
                <div className="flex flex-col items-center flex-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Old Stage</span>
                  <span className="font-bold text-slate-800 capitalize mt-1">
                    {selectedFileForMove.stage.replace("-", " ")}
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400" />
                <div className="flex flex-col items-center flex-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">New Stage</span>
                  <span className="font-bold text-indigo-600 capitalize mt-1">
                    {targetStage.replace("-", " ")}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Reason for Move (Optional)</label>
                <textarea
                  rows={3}
                  value={moveReason}
                  onChange={(e) => setMoveReason(e.target.value)}
                  placeholder="Provide brief verification explanation..."
                  className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:bg-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button
                onClick={confirmStageMove}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
              >
                Confirm Move
              </button>
              <button
                onClick={() => setSelectedFileForMove(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
