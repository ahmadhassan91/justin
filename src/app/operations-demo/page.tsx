"use client";

import React from "react";
import Link from "next/link";
import { useRole } from "@/context/RoleContext";
import { UserRole } from "@/types/domain";
import { 
  BarChart3, 
  User, 
  FileText, 
  ClipboardCheck, 
  TrendingUp, 
  Sparkles 
} from "lucide-react";

interface RoleCard {
  role: UserRole;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  hoverColor: string;
  textColor: string;
  focusAreas: string[];
}

export default function OperationsDemoPage() {
  const { changeRole } = useRole();

  const cards: RoleCard[] = [
    {
      role: "management",
      title: "Management & Operations",
      description: "Oversee the complete pipeline, identify bottlenecks, track cycle times, and monitor workload distribution.",
      icon: <BarChart3 className="w-8 h-8" />,
      color: "bg-indigo-50 border-indigo-100 hover:border-indigo-300",
      hoverColor: "hover:shadow-indigo-100",
      textColor: "text-indigo-700",
      focusAreas: ["Overall Pipeline Performance", "Bottlenecks & Cycle Times", "AI Management Briefs"]
    },
    {
      role: "loan-officer",
      title: "Loan Officer / Sales",
      description: "Prioritize client relationships, track pending documents, and draft communication follow-ups.",
      icon: <User className="w-8 h-8" />,
      color: "bg-emerald-50 border-emerald-100 hover:border-emerald-300",
      hoverColor: "hover:shadow-emerald-100",
      textColor: "text-emerald-700",
      focusAreas: ["Today's Outreach Priorities", "AI-Drafted Reminders", "Borrower Pipeline Progress"]
    },
    {
      role: "processor",
      title: "Processor / Operations",
      description: "Coordinate files through documentation steps, resolve verification alerts, and handle team handoffs.",
      icon: <FileText className="w-8 h-8" />,
      color: "bg-blue-50 border-blue-100 hover:border-blue-300",
      hoverColor: "hover:shadow-blue-100",
      textColor: "text-blue-700",
      focusAreas: ["Document Checklist Control", "Overdue Task Resolution", "AI Blocker Summaries"]
    },
    {
      role: "underwriter",
      title: "Underwriter",
      description: "Review file details, evaluate compliance checks, check data changes, and audit policy flags.",
      icon: <ClipboardCheck className="w-8 h-8" />,
      color: "bg-violet-50 border-violet-100 hover:border-violet-300",
      hoverColor: "hover:shadow-violet-100",
      textColor: "text-violet-700",
      focusAreas: ["Underwriting Review Queue", "Income Discrepancy Auditing", "Compliance Flags"]
    }
  ];

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 py-16 sm:px-6 lg:px-8 bg-[#f5f6f0]">
      <div className="max-w-4xl w-full text-center space-y-6 mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-600">
          <Sparkles className="w-3.5 h-3.5 text-[#205747]" />
          Interactive Demo Portal
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
          Welcome to <span className="text-[#205747]">MortgageOps AI</span>
        </h1>
        <p className="max-w-2xl mx-auto text-lg text-slate-600">
          A role-based mortgage operations intelligence and helper layer. Choose a workspace below to enter the simulation.
        </p>
      </div>

      <Link href="/pos" className="mb-8 flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 mortgage-hero rounded-[1.5rem] px-6 py-6 text-white transition hover:ring-2 hover:ring-[#32765e] hover:ring-offset-2">
        <span>
          <strong className="block text-xl">Partner referrals &amp; pre-approval</strong>
          <span className="text-sm text-[#d4e6dc]">Explore the Signature Expanded business-purpose loan demo.</span>
        </span>
        <span className="rounded-full border border-white/30 px-4 py-2.5 text-sm font-semibold">Open mortgage POS →</span>
      </Link>

      <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-2 gap-6">
        {cards.map((card) => (
          <button
            key={card.role}
            onClick={() => changeRole(card.role)}
            className={`flex flex-col text-left p-6 rounded-2xl border transition-all duration-300 cursor-pointer ${card.color} ${card.hoverColor} hover:shadow-xl hover:-translate-y-1 bg-white`}
            id={`role-btn-${card.role}`}
          >
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-xl bg-white border border-slate-100 ${card.textColor} shadow-sm`}>
                {card.icon}
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-slate-900">{card.title}</h3>
                <span className="inline-block text-xs font-medium uppercase tracking-wider text-slate-400">
                  Role Workspace
                </span>
              </div>
            </div>
            
            <p className="mt-4 text-slate-600 text-sm leading-relaxed flex-1">
              {card.description}
            </p>

            <div className="mt-6 border-t border-slate-100 pt-4 w-full">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                Key Focus Areas
              </h4>
              <ul className="grid grid-cols-1 gap-1">
                {card.focusAreas.map((area, index) => (
                  <li key={index} className="text-xs text-slate-600 flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-slate-400" />
                    {area}
                  </li>
                ))}
              </ul>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-12 text-slate-400 text-xs flex flex-col items-center gap-1">
        <div>Demo environment · Synthetic borrower data</div>
        <div>AI-assisted review only · No real financial decisions are executed.</div>
      </div>
    </div>
  );
}
