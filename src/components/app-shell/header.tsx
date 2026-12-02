"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRole } from "@/context/RoleContext";
import { UserRole, MortgageFile } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { useRouter } from "next/navigation";
import { 
  Search, 
  Bell, 
  ChevronDown, 
  Sparkles, 
  X,
  UserSquare2,
  Undo2,
  FileCode2
} from "lucide-react";

export default function Header() {
  const router = useRouter();
  const { role, changeRole } = useRole();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MortgageFile[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Role details mapping
  const roleDetails: Record<UserRole, { label: string; color: string; avatar: string; name: string }> = {
    management: { label: "Management", color: "bg-indigo-600 text-white", avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150", name: "Sarah Jenkins (Director)" },
    "loan-officer": { label: "Loan Officer", color: "bg-emerald-600 text-white", avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150", name: "Ethan Brooks (LO)" },
    processor: { label: "Processor", color: "bg-blue-600 text-white", avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150", name: "Nina Patel (Operations)" },
    underwriter: { label: "Underwriter", color: "bg-violet-600 text-white", avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150", name: "Jordan Lee (Underwriting)" }
  };

  const currentRoleInfo = roleDetails[role];

  // Hotkey for search (Cmd+K or Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Autofocus input when search overlay opens
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  // Handle Search Input Change
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setSearchResults([]);
      return;
    }

    const fetchResults = async () => {
      const repo = getRepository();
      const files = await repo.getFiles({ search: searchQuery });
      setSearchResults(files.slice(0, 5)); // show top 5 results
    };

    fetchResults();
  }, [searchQuery]);

  const handleResultClick = (fileId: string) => {
    setSearchOpen(false);
    setSearchQuery("");
    router.push(`/files/${fileId}?role=${role}`);
  };

  const handleResetData = async () => {
    if (confirm("Are you sure you want to reset all mock data back to its original state?")) {
      const repo = getRepository();
      await repo.resetDemoData();
      window.location.reload();
    }
  };

  return (
    <>
      <header className="h-16 bg-white border-b border-slate-200 fixed top-0 right-0 left-64 flex items-center justify-between px-8 z-20 shadow-sm">
        {/* Search Trigger */}
        <div className="flex-1 max-w-md">
          <button
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center justify-between gap-3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-400 hover:bg-slate-100/50 hover:border-slate-300 transition-all text-sm group cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 group-hover:text-slate-500" />
              <span>Search borrowers, files, owners...</span>
            </div>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded shadow-sm uppercase">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-4">
          {/* Reset Demo Data Action */}
          <button
            onClick={handleResetData}
            title="Reset Mock Data"
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-200 transition-all flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Undo2 className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Reset Demo</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg relative cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border border-white" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-800">Alerts Triage</span>
                  <span className="text-[10px] bg-indigo-50 text-indigo-600 font-semibold px-2 py-0.5 rounded-full">
                    3 Active
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <div className="px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition cursor-pointer">
                    <p className="text-xs font-bold text-slate-800">JMB-1028 Stagnation Flag</p>
                    <p className="text-[11px] text-slate-500 mt-1">Maria Rodriguez has been stagnant in Documents Pending for 6 days.</p>
                  </div>
                  <div className="px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition cursor-pointer">
                    <p className="text-xs font-bold text-slate-800">JMB-1041 Mismatch Verification</p>
                    <p className="text-[11px] text-slate-500 mt-1">David Chen: Newly uploaded tax transcript differs from application value.</p>
                  </div>
                  <div className="px-4 py-3 hover:bg-slate-50 transition cursor-pointer">
                    <p className="text-xs font-bold text-slate-800">JMB-1060 Handoff Delay</p>
                    <p className="text-[11px] text-slate-500 mt-1">Olivia Martin: Processing handoff task is currently 2 days overdue.</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="w-px h-6 bg-slate-200" />

          {/* Role Selector Trigger */}
          <div className="relative group/switcher">
            <button className="flex items-center gap-2.5 px-3 py-1.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all text-left cursor-pointer">
              <span className={`w-2.5 h-2.5 rounded-full ${role === 'management' ? 'bg-indigo-500' : role === 'loan-officer' ? 'bg-emerald-500' : role === 'processor' ? 'bg-blue-500' : 'bg-violet-500'}`} />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-bold text-slate-400 leading-none">Viewing As</span>
                <span className="text-sm font-bold text-slate-800 leading-tight flex items-center gap-1.5">
                  {currentRoleInfo.label}
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </span>
              </div>
            </button>

            {/* Role Dropdown */}
            <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 opacity-0 invisible group-hover/switcher:opacity-100 group-hover/switcher:visible transition-all duration-150 z-50">
              <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Select Workspace Role
              </div>
              
              <button
                onClick={() => changeRole("management")}
                className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-slate-50 flex items-center justify-between cursor-pointer ${role === 'management' ? 'text-indigo-600 bg-indigo-50/20' : 'text-slate-600'}`}
              >
                <span>Management View</span>
                {role === 'management' && <Sparkles className="w-3.5 h-3.5 text-indigo-500" />}
              </button>
              
              <button
                onClick={() => changeRole("loan-officer")}
                className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-slate-50 flex items-center justify-between cursor-pointer ${role === 'loan-officer' ? 'text-emerald-600 bg-emerald-50/20' : 'text-slate-600'}`}
              >
                <span>Loan Officer View</span>
                {role === 'loan-officer' && <Sparkles className="w-3.5 h-3.5 text-emerald-500" />}
              </button>
              
              <button
                onClick={() => changeRole("processor")}
                className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-slate-50 flex items-center justify-between cursor-pointer ${role === 'processor' ? 'text-blue-600 bg-blue-50/20' : 'text-slate-600'}`}
              >
                <span>Processor View</span>
                {role === 'processor' && <Sparkles className="w-3.5 h-3.5 text-blue-500" />}
              </button>
              
              <button
                onClick={() => changeRole("underwriter")}
                className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-slate-50 flex items-center justify-between cursor-pointer ${role === 'underwriter' ? 'text-violet-600 bg-violet-50/20' : 'text-slate-600'}`}
              >
                <span>Underwriter View</span>
                {role === 'underwriter' && <Sparkles className="w-3.5 h-3.5 text-violet-500" />}
              </button>
            </div>
          </div>

          <div className="w-px h-6 bg-slate-200 hidden md:block" />

          {/* User Details */}
          <div className="hidden md:flex items-center gap-3">
            <div className="flex flex-col text-right">
              <span className="text-xs font-bold text-slate-800 leading-tight">
                {currentRoleInfo.name}
              </span>
              <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase leading-none">
                Austin Branch
              </span>
            </div>
            <img
              src={currentRoleInfo.avatar}
              alt={currentRoleInfo.label}
              className="w-9 h-9 rounded-xl object-cover border border-slate-200 shadow-sm"
            />
          </div>
        </div>
      </header>

      {/* Global Command Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-start justify-center pt-[15vh]">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Input Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
              <Search className="w-5 h-5 text-slate-400" />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by borrower name, loan ID, property city..."
                type="text"
                className="flex-1 bg-transparent border-0 outline-none text-slate-800 placeholder-slate-400 text-sm focus:ring-0"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Results Panel */}
            <div className="max-h-96 overflow-y-auto p-2">
              {searchQuery.trim() === "" ? (
                <div className="p-8 text-center text-slate-400 space-y-2">
                  <FileCode2 className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium">Search for active mortgage files</p>
                  <p className="text-xs">Type to search for David, Maria, Conventional, Texas, etc.</p>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-8 text-center text-slate-400 space-y-1">
                  <p className="text-sm font-medium">No mortgage files match current filter</p>
                  <p className="text-xs">Check spelling or search for alternative loan properties.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Mortgage Files ({searchResults.length})
                  </div>
                  {searchResults.map((file) => (
                    <button
                      key={file.id}
                      onClick={() => handleResultClick(file.id)}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-50 transition flex items-center justify-between border border-transparent hover:border-slate-100 cursor-pointer"
                    >
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-800">{file.borrowerName}</span>
                        <span className="text-xs text-slate-400 flex items-center gap-1.5">
                          {file.id} · {file.loanType} · ${file.loanAmount?.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          file.health === 'on-track' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : file.health === 'needs-attention'
                            ? 'bg-amber-50 text-amber-700 border border-amber-100'
                            : file.health === 'at-risk'
                            ? 'bg-red-50 text-red-700 border border-red-100'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                        }`}>
                          {file.health}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {file.stage.replace("-", " ")}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Command Footer */}
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
              <span>Use ↑↓ to navigate, Enter to select</span>
              <span>ESC to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
