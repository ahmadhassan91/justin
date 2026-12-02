"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRole } from "@/context/RoleContext";
import { 
  KanbanSquare, 
  FolderOpen, 
  Sparkles, 
  ShieldCheck, 
  Network,
  Home
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
}

export default function Sidebar() {
  const pathname = usePathname();
  const { role } = useRole();

  const navigation: NavItem[] = [
    { name: "Dashboard", href: `/dashboard?role=${role}`, icon: <Home className="w-5 h-5" /> },
    { name: "Pipeline", href: `/pipeline?role=${role}`, icon: <KanbanSquare className="w-5 h-5" /> },
    { name: "Files", href: `/files?role=${role}`, icon: <FolderOpen className="w-5 h-5" /> },
    { name: "AI Operations", href: `/ai-operations?role=${role}`, icon: <Sparkles className="w-5 h-5" /> },
    { name: "Compliance Assist", href: `/compliance?role=${role}`, icon: <ShieldCheck className="w-5 h-5" /> },
    { name: "Integrations", href: `/integrations?role=${role}`, icon: <Network className="w-5 h-5" /> },
  ];

  const isLinkActive = (href: string) => {
    // Exact match or base path match (excluding query parameters)
    const baseHref = href.split("?")[0];
    return pathname.startsWith(baseHref);
  };

  return (
    <aside className="w-64 bg-[#123d35] text-slate-100 flex flex-col h-screen fixed left-0 top-0 border-r border-[#2e594d] z-30">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-[#2e594d] gap-3">
        <div className="w-8 h-8 rounded-lg bg-[#2b6956] flex items-center justify-center font-bold text-white tracking-wider">
          M
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-sm tracking-tight text-white">MortgageOps AI</span>
          <span className="text-[10px] text-[#c4d8ce] font-semibold tracking-wider uppercase">Operations Portal</span>
        </div>
        <span className="ml-auto px-1.5 py-0.5 rounded bg-[#98c8a7]/20 text-[9px] font-bold text-[#b9e3c1] border border-[#98c8a7]/30 uppercase tracking-widest">
          POC
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const active = isLinkActive(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                active 
                  ? "bg-[#245146] text-white shadow-sm border-l-4 border-[#98c8a7] pl-2" 
                  : "text-[#c4d8ce] hover:bg-[#245146]/50 hover:text-slate-200"
              }`}
              id={`nav-link-${item.name.toLowerCase().replace(" ", "-")}`}
            >
              <div className={active ? "text-[#b9e3c1]" : "text-[#c4d8ce]"}>
                {item.icon}
              </div>
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer Area */}
      <div className="p-4 border-t border-[#2e594d] bg-[#0d3029] text-[10px] text-[#aec7bb] space-y-1">
        <div className="flex items-center gap-1.5 font-medium text-[#c4d8ce]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#98c8a7] animate-pulse" />
          Demo Environment
        </div>
        <div className="leading-relaxed">
          Synthetic borrower records are simulated. AI analysis is helper only.
        </div>
      </div>
    </aside>
  );
}
