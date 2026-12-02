"use client";

import React, { useState } from "react";
import { 
  Network, 
  Server, 
  Database, 
  ArrowRight, 
  CheckCircle,
  HelpCircle,
  FileText,
  UserCheck,
  Brain,
  Layers,
  Sparkles
} from "lucide-react";

interface Capability {
  name: string;
  description: string;
  standalone: boolean;
  crm: boolean;
  human: string;
}

export default function IntegrationsPage() {
  const [activeTab, setActiveTab] = useState<"standalone" | "salesforce" | "hybrid">("hybrid");

  const capabilities: Capability[] = [
    { name: "Stagnation Detection", description: "Daily evaluation of mortgage files stage-aging and blocker identification.", standalone: true, crm: true, human: "Depends (review alerts before LO task queue updates)" },
    { name: "AI File Summary", description: "Deterministic operational file reviews highlighting delays and asset statuses.", standalone: true, crm: true, human: "Yes (underwriter verifies file brief validation)" },
    { name: "Follow-up Drafting", description: "Generates custom outreach follow-ups for outstanding documents.", standalone: true, crm: true, human: "Yes (human copy/edits before dispatch)" },
    { name: "Review Change Summary", description: "Highlights incoming data alterations since prior human review.", standalone: true, crm: true, human: "Yes (underwriter confirms discrepancies)" },
    { name: "Compliance Assist", description: "Automates document presence checklists prior to compliance review.", standalone: true, crm: true, human: "Yes (auditor performs final sign-off)" },
    { name: "Management Intelligence", description: "Pipeline cycle-time analytics and team workload capacity dashboards.", standalone: true, crm: false, human: "No (read-only analytical charts)" },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">Integration Architecture</h1>
        <p className="text-sm text-slate-500 mt-1">
          Deploy MortgageOps AI as a standalone platform, an intelligence layer, or a hybrid workflow system.
        </p>
      </div>

      {/* Architecture Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex border-b border-slate-200 overflow-x-auto pb-px">
          {[
            { id: "standalone", label: "Standalone System", desc: "All-in-one operations platform" },
            { id: "salesforce", label: "Salesforce Integrated", desc: "Intelligence layer inside CRM" },
            { id: "hybrid", label: "Hybrid Deployment (Recommended)", desc: "CRM syncs with helper portal" }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 text-left px-5 py-3 border-b-2 transition-all cursor-pointer min-w-[200px] ${
                activeTab === tab.id 
                  ? "border-b-indigo-650 text-indigo-650 bg-indigo-50/20" 
                  : "border-b-transparent text-slate-400 hover:text-slate-700"
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-wider">{tab.label}</div>
              <div className="text-[10px] text-slate-400 font-semibold mt-0.5">{tab.desc}</div>
            </button>
          ))}
        </div>

        {/* Tab Diagrams */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center py-4">
          {/* Visual Diagram */}
          <div className="bg-slate-900 rounded-xl p-8 text-white min-h-[300px] flex items-center justify-center border border-slate-800 shadow-inner relative overflow-hidden">
            <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:20px_20px]" />
            <div className="absolute right-0 top-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
            
            {activeTab === "standalone" && (
              <div className="w-full max-w-sm space-y-6 relative z-10 font-mono text-xs">
                <div className="text-center bg-indigo-600 px-3 py-2 rounded-lg font-bold border border-indigo-500">
                  Users (LOs, Processors, UWs)
                </div>
                <div className="flex justify-center text-slate-400"><ArrowRight className="w-5 h-5 rotate-90" /></div>
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-3 shadow-lg">
                  <div className="text-center font-bold pb-2 border-b border-slate-700 text-indigo-300">
                    MortgageOps AI Platform
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-350">
                    <div className="bg-slate-900/60 p-2 rounded border border-slate-750">├─ Mortgage Files</div>
                    <div className="bg-slate-900/60 p-2 rounded border border-slate-750">├─ Tasks & Workflow</div>
                    <div className="bg-slate-900/60 p-2 rounded border border-slate-750">├─ Documents Metadata</div>
                    <div className="bg-slate-900/60 p-2 rounded border border-slate-750">├─ AI Triage Operations</div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "salesforce" && (
              <div className="w-full max-w-sm space-y-4 relative z-10 font-mono text-xs">
                <div className="text-center bg-blue-600 px-3 py-2 rounded-lg font-bold border border-blue-500 flex items-center justify-center gap-1.5">
                  <Database className="w-4 h-4" />
                  Salesforce CRM (System of Record)
                </div>
                <div className="flex justify-center text-slate-400"><ArrowRight className="w-4 h-4 rotate-90" /></div>
                <div className="text-center bg-slate-850 px-3 py-1.5 rounded-lg border border-slate-750 text-slate-400 text-[10px]">
                  Real-time Integration Layer (API / Webhooks)
                </div>
                <div className="flex justify-center text-slate-400"><ArrowRight className="w-4 h-4 rotate-90" /></div>
                <div className="bg-slate-800 border border-slate-750 rounded-xl p-3 space-y-2">
                  <div className="text-center font-bold text-indigo-300">MortgageOps AI Engine</div>
                  <div className="text-[9px] text-slate-400 flex justify-center gap-4">
                    <span>• AI Alerts</span>
                    <span>• Summaries</span>
                    <span>• Draft templates</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "hybrid" && (
              <div className="w-full max-w-sm space-y-4 relative z-10 font-mono text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-650/40 p-2.5 rounded-lg border border-blue-550 text-center font-bold text-slate-200">
                    CRM Database
                  </div>
                  <div className="bg-slate-800 p-2.5 rounded-lg border border-slate-700 text-center font-bold text-slate-200">
                    Workflow Platform
                  </div>
                </div>
                <div className="flex justify-center text-slate-400">
                  <ArrowRight className="w-4 h-4 rotate-90" />
                </div>
                <div className="bg-slate-850 border border-slate-750 rounded-xl p-3 text-center">
                  <span className="font-bold text-indigo-300">MortgageOps AI Triage</span>
                  <div className="mt-2 text-[9px] text-slate-400 space-y-1">
                    <p>├─ Read CRM File Pipelines & Activity logs</p>
                    <p>├─ Surface Stagnancy Alerts & Change Logs</p>
                    <p>└─ Push Operations Tasks & AI drafts to CRM</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Description details */}
          <div className="space-y-4">
            {activeTab === "standalone" && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Standalone Platform</h3>
                <p className="text-xs text-slate-650 leading-relaxed">
                  MortgageOps AI owns the complete operational workflow and presents one unified workspace. The platform stores borrower databases, checklist requirements, and communications natively.
                </p>
                <div className="p-3 bg-indigo-50 border border-indigo-150 rounded-lg">
                  <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider block">Best for:</span>
                  <ul className="list-disc pl-4 text-xs text-slate-600 mt-1.5 space-y-1">
                    <li>Operations teams looking to replace fragmented, legacy document trackers.</li>
                    <li>Experimental loan pipelines that require rapid setup.</li>
                    <li>Standalone mortgage brokers without deep CRM infrastructure investments.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "salesforce" && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Salesforce Integrated</h3>
                <p className="text-xs text-slate-650 leading-relaxed">
                  Salesforce remains the core system of record. MortgageOps AI operates in the background, reading loan fields via Salesforce APIs, running diagnostic models, and displaying briefs/outreach templates inside Salesforce custom components.
                </p>
                <div className="p-3 bg-blue-50 border border-blue-150 rounded-lg">
                  <span className="text-[10px] font-extrabold text-blue-700 uppercase tracking-wider block">Best for:</span>
                  <ul className="list-disc pl-4 text-xs text-slate-600 mt-1.5 space-y-1">
                    <li>Organizations with extensive custom apex configurations in Salesforce CRM.</li>
                    <li>Lending groups that prioritize keeping all staff in a single interface.</li>
                    <li>Gradual adoption paths testing AI triage algorithms inside existing fields.</li>
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "hybrid" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">Hybrid Deployment</h3>
                  <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-[9px] font-bold border border-indigo-200 uppercase">
                    Recommended Exploration Path
                  </span>
                </div>
                <p className="text-xs text-slate-650 leading-relaxed">
                  Sales and customer files remain securely stored in the CRM (such as Salesforce), while operational document checklists, task triage, and AI drafting capabilities live in MortgageOps AI. 
                </p>
                <div className="p-3.5 bg-indigo-950 text-slate-100 rounded-xl border border-indigo-900">
                  <p className="text-xs leading-relaxed text-slate-200">
                    &quot;Final architecture depends on current systems, database ownership rules, API call limits, and the modular AI components already under development by your engineering team.&quot;
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modular Capabilities Grid */}
      <div className="space-y-4">
        <h2 className="font-bold text-slate-900 text-base border-b border-slate-200 pb-3">
          Modular Capabilities Matrix
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {capabilities.map((cap) => (
            <div key={cap.name} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-sm flex flex-col justify-between">
              <div className="space-y-2">
                <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-indigo-600" />
                  {cap.name}
                </h4>
                <p className="text-xs text-slate-500 leading-normal">{cap.description}</p>
              </div>

              <div className="border-t border-slate-100 pt-3 text-[10px] space-y-1.5 text-slate-500 font-semibold">
                <div className="flex justify-between">
                  <span>Standalone Operation:</span>
                  <span className="text-slate-800">{cap.standalone ? "Yes" : "No"}</span>
                </div>
                <div className="flex justify-between">
                  <span>CRM Integration:</span>
                  <span className="text-slate-800">{cap.crm ? "Yes" : "No"}</span>
                </div>
                <div className="flex justify-between items-start">
                  <span>Human Checkpoint:</span>
                  <span className="text-indigo-600 text-right max-w-[120px] leading-tight font-bold">{cap.human}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
