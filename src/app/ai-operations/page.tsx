"use client";

import React, { useState, useEffect } from "react";
import { useRole } from "@/context/RoleContext";
import { AIAlert, AIAlertType } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { useRouter } from "next/navigation";
import { 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Eye, 
  Trash2, 
  SlidersHorizontal,
  FlameKindling,
  History,
  Hourglass,
  Clock,
  Compass,
  Lightbulb
} from "lucide-react";

export default function AIOperationsPage() {
  const router = useRouter();
  const { role } = useRole();

  const [alerts, setAlerts] = useState<AIAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const repo = getRepository();
      const allAlerts = await repo.getAlerts({ status: "open" });
      setAlerts(allAlerts);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleResolve = async (alertId: string) => {
    try {
      const repo = getRepository();
      await repo.updateAlertStatus(alertId, "resolved");
      fetchAlerts();
      alert("Alert resolved. The action is recorded in the activity history.");
    } catch (e) {
      console.error(e);
    }
  };

  const handleDismiss = async (alertId: string) => {
    try {
      const repo = getRepository();
      await repo.updateAlertStatus(alertId, "dismissed");
      fetchAlerts();
      alert("Alert dismissed.");
    } catch (e) {
      console.error(e);
    }
  };

  const handleReviewFile = (fileId: string) => {
    router.push(`/files/${fileId}?role=${role}`);
  };

  // Filtered alerts
  const filteredAlerts = alerts.filter((alert) => {
    // 1. Category filter
    let categoryMatch = false;
    if (activeFilter === "all") categoryMatch = true;
    else if (activeFilter === "stagnation" && alert.type === "stagnation") categoryMatch = true;
    else if (activeFilter === "missing-information" && alert.type === "missing-information") categoryMatch = true;
    else if (activeFilter === "overdue-handoff" && alert.type === "overdue-handoff") categoryMatch = true;
    else if (activeFilter === "human-review" && alert.type === "human-review") categoryMatch = true;
    else if (activeFilter === "communication" && alert.type === "communication") categoryMatch = true;

    if (!categoryMatch) return false;

    // 2. Role filter
    if (role === "loan-officer") {
      return alert.type === "stagnation" || alert.type === "communication";
    }
    if (role === "processor") {
      return alert.type === "stagnation" || alert.type === "missing-information" || alert.type === "overdue-handoff";
    }
    if (role === "underwriter") {
      return alert.type === "human-review" || alert.type === "missing-information";
    }

    return true;
  });

  // KPIs Calculations
  const openAlertsCount = alerts.length;
  const stagnantCount = alerts.filter(a => a.type === "stagnation").length;
  const reviewCount = alerts.filter(a => a.type === "human-review").length;
  const followUpCount = alerts.filter(a => a.type === "communication").length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">AI Operations Center</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review AI-detected bottlenecks, suggested follow-ups, and automated workflow checkpoints.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-semibold text-indigo-700">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          AI Assists · Your Team Decides
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Open AI Alerts</span>
          <span className="text-2xl font-extrabold text-slate-900 block mt-2">{openAlertsCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Stagnant Files</span>
          <span className="text-2xl font-extrabold text-amber-600 block mt-2">{stagnantCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Suggested Follow-ups</span>
          <span className="text-2xl font-extrabold text-indigo-600 block mt-2">{followUpCount || 1}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Reviews Requested</span>
          <span className="text-2xl font-extrabold text-violet-650 block mt-2">{reviewCount}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Est. Hours Saved</span>
          <span className="text-2xl font-extrabold text-emerald-600 block mt-2">31 hrs</span>
          <span className="text-[9px] text-slate-400 font-semibold block mt-1 leading-none">From automated triage & drafting</span>
        </div>
      </div>

      {/* Grid: Alerts Queue & Filters */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="font-bold text-slate-900 text-base">Priority Triage Alerts</h2>
          
          {/* Filters Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: "All Alerts" },
              { id: "stagnation", label: "Stagnation" },
              { id: "overdue-handoff", label: "Handoff Delays" },
              { id: "human-review", label: "Human Review Flags" }
            ].map(filter => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold transition cursor-pointer ${
                  activeFilter === filter.id 
                    ? "bg-slate-900 text-white" 
                    : "bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Alerts Grid */}
        {loading ? (
          <div className="text-center py-12 text-slate-400">Loading AI queue...</div>
        ) : filteredAlerts.length === 0 ? (
          <div className="bg-white p-12 text-center text-slate-400 border border-slate-200 rounded-xl space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-semibold">No open AI alerts for this view</p>
            <p className="text-xs">New operational issues will appear here when detected.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAlerts.map((alert) => {
              const severityStyles = {
                high: "bg-red-50 text-red-700 border-red-100",
                warning: "bg-amber-50 text-amber-700 border-amber-100",
                info: "bg-slate-100 text-slate-600"
              };

              return (
                <div 
                  key={alert.id} 
                  className={`bg-white rounded-xl border p-5 flex flex-col justify-between gap-4 transition shadow-sm hover:shadow-md ${
                    alert.severity === 'high' ? 'border-red-200' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-bold border uppercase tracking-wider ${severityStyles[alert.severity]}`}>
                        {alert.severity} Severity
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        Detected: {new Date(alert.detectedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                        {alert.title}
                      </h4>
                      <span className="text-[10px] font-bold text-indigo-600 uppercase">
                        File ID: {alert.fileId}
                      </span>
                      <p className="text-xs text-slate-500 leading-relaxed mt-2">{alert.explanation}</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5 space-y-1 text-xs">
                      <span className="font-bold text-[9px] text-slate-400 uppercase tracking-wider block">Recommended Next Action:</span>
                      <p className="text-slate-700 font-medium">{alert.recommendation}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                      Confidence: High
                    </span>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReviewFile(alert.fileId)}
                        className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Review File
                      </button>
                      <button
                        onClick={() => handleResolve(alert.id)}
                        className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded text-[10px] font-bold transition border border-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Resolve
                      </button>
                      <button
                        onClick={() => handleDismiss(alert.id)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 rounded transition border border-transparent hover:border-slate-200 cursor-pointer"
                        title="Dismiss alert"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Automation Opportunities Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-slate-900 text-base border-b border-slate-100 pb-3 flex items-center gap-1.5">
          <Lightbulb className="w-5 h-5 text-indigo-500" />
          Workflow Automation Opportunities
        </h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px] pb-2">
                <th className="pb-3 pl-2">Opportunity</th>
                <th className="pb-3">Current Pattern</th>
                <th className="pb-3">Suggested Automation</th>
                <th className="pb-3">Human Checkpoint</th>
                <th className="pb-3 pr-2 text-right">Estimated Impact</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="py-3.5 pl-2 font-bold text-slate-800">Repeated document reminders</td>
                <td className="py-3.5 text-slate-550 font-medium">31 manual reminders in the last 30 days</td>
                <td className="py-3.5 text-slate-600">Draft reminders when required documents remain missing for 3 days</td>
                <td className="py-3.5 text-indigo-650 font-bold">Review before task creation or sending</td>
                <td className="py-3.5 pr-2 text-right text-emerald-600 font-bold">High Impact</td>
              </tr>
              <tr className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="py-3.5 pl-2 font-bold text-slate-800">Stagnant file monitoring</td>
                <td className="py-3.5 text-slate-550 font-medium">Daily manual stage checks</td>
                <td className="py-3.5 text-slate-600">Daily stage-aging evaluation & alerting</td>
                <td className="py-3.5 text-indigo-650 font-bold">Operations manager reviews escalations</td>
                <td className="py-3.5 pr-2 text-right text-emerald-600 font-bold">Medium Impact</td>
              </tr>
              <tr className="hover:bg-slate-50 transition">
                <td className="py-3.5 pl-2 font-bold text-slate-800">Underwriting change summary</td>
                <td className="py-3.5 text-slate-550 font-medium">Underwriters manually audit logs for revisions</td>
                <td className="py-3.5 text-slate-600">Summarize new information since prior review</td>
                <td className="py-3.5 text-indigo-650 font-bold">Underwriter validates summary checklist</td>
                <td className="py-3.5 pr-2 text-right text-emerald-600 font-bold">High Impact</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
