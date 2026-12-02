"use client";

import React, { useState, useEffect } from "react";
import { useRole } from "@/context/RoleContext";
import { MortgageFile, MortgageStage, FileHealth } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { useRouter } from "next/navigation";
import { 
  Search, 
  ChevronRight,
  FolderPlus,
  ArrowUpDown,
  Filter
} from "lucide-react";

export default function FileDirectoryPage() {
  const router = useRouter();
  const { role } = useRole();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStage, setSelectedStage] = useState<string>("all");
  const [selectedHealth, setSelectedHealth] = useState<string>("all");
  const [selectedOwner, setSelectedOwner] = useState<string>("all");
  const [selectedLoanType, setSelectedLoanType] = useState<string>("all");

  const [files, setFiles] = useState<MortgageFile[]>([]);
  const [loading, setLoading] = useState(true);

  // Sorting
  const [sortField, setSortField] = useState<keyof MortgageFile>("id");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  useEffect(() => {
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
    fetchFiles();
  }, []);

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

  const handleRowClick = (fileId: string) => {
    router.push(`/files/${fileId}?role=${role}`);
  };

  const handleSort = (field: keyof MortgageFile) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  // Filtered and Sorted list
  const processedFiles = files
    .filter((file) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          file.borrowerName.toLowerCase().includes(q) ||
          file.id.toLowerCase().includes(q) ||
          file.propertyCity.toLowerCase().includes(q) ||
          file.propertyState.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .filter(f => selectedStage === "all" ? true : f.stage === selectedStage)
    .filter(f => selectedHealth === "all" ? true : f.health === selectedHealth)
    .filter(f => selectedOwner === "all" ? true : f.ownerName === selectedOwner)
    .filter(f => selectedLoanType === "all" ? true : f.loanType.toLowerCase() === selectedLoanType.toLowerCase())
    .sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;

      if (typeof valA === "string" && typeof valB === "string") {
        return sortOrder === "asc" 
          ? valA.localeCompare(valB) 
          : valB.localeCompare(valA);
      }

      if (typeof valA === "number" && typeof valB === "number") {
        return sortOrder === "asc" ? valA - valB : valB - valA;
      }

      return 0;
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Mortgage Files</h1>
          <p className="text-sm text-slate-500 mt-1">
            Search, filter, and audit operational files across the active lending pipeline.
          </p>
        </div>
        <button
          onClick={() => alert("New loan initiation is out of scope for this POC.")}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition shadow-sm self-start md:self-auto cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          Create File
        </button>
      </div>

      {/* Filter panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search borrower, state..."
            className="pl-9 pr-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Stage */}
        <select
          value={selectedStage}
          onChange={(e) => setSelectedStage(e.target.value)}
          className="px-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
        >
          <option value="all">All Stages</option>
          <option value="application-started">Application Started</option>
          <option value="documents-pending">Documents Pending</option>
          <option value="processing">Processing</option>
          <option value="underwriting">Underwriting</option>
          <option value="conditions">Conditions</option>
          <option value="approved">Approved</option>
          <option value="closing">Closing</option>
        </select>

        {/* Health */}
        <select
          value={selectedHealth}
          onChange={(e) => setSelectedHealth(e.target.value)}
          className="px-3 py-1.5 w-full bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 focus:bg-white focus:border-indigo-500 focus:outline-none cursor-pointer"
        >
          <option value="all">All Health States</option>
          <option value="on-track">On Track</option>
          <option value="needs-attention">Needs Attention</option>
          <option value="at-risk">At Risk</option>
          <option value="stagnant">Stagnant</option>
        </select>

        {/* Owner */}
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

        {/* Loan type */}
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

      {/* Directory Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <span className="font-bold text-slate-800 text-sm">File Directory</span>
          <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-extrabold">
            {processedFiles.length} files matching
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px] bg-slate-50/50">
                <th className="py-3 pl-6">
                  <button onClick={() => handleSort("id")} className="flex items-center gap-1 hover:text-slate-600 font-bold cursor-pointer">
                    File ID
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3">
                  <button onClick={() => handleSort("borrowerName")} className="flex items-center gap-1 hover:text-slate-600 font-bold cursor-pointer">
                    Borrower
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3">Property</th>
                <th className="py-3">
                  <button onClick={() => handleSort("loanAmount")} className="flex items-center gap-1 hover:text-slate-600 font-bold cursor-pointer">
                    Amount
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3">Type</th>
                <th className="py-3">Stage</th>
                <th className="py-3">Health</th>
                <th className="py-3">Owner</th>
                <th className="py-3 pr-6 text-right">Last Activity</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-slate-400">Loading directory...</td>
                </tr>
              ) : processedFiles.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-slate-400">No files found matching filters.</td>
                </tr>
              ) : (
                processedFiles.map((file) => (
                  <tr
                    key={file.id}
                    onClick={() => handleRowClick(file.id)}
                    className="border-b border-slate-100 hover:bg-slate-50 transition cursor-pointer group"
                  >
                    <td className="py-4 pl-6 font-bold text-slate-800 group-hover:text-indigo-600">
                      {file.id}
                    </td>
                    <td className="py-4 font-semibold text-slate-600">{file.borrowerName}</td>
                    <td className="py-4 text-slate-500 font-medium">
                      {file.propertyCity}, {file.propertyState}
                    </td>
                    <td className="py-4 font-bold text-slate-800">
                      ${file.loanAmount?.toLocaleString()}
                    </td>
                    <td className="py-4 text-slate-500 font-semibold">{file.loanType}</td>
                    <td className="py-4 capitalize font-semibold text-slate-600">{file.stage.replace("-", " ")}</td>
                    <td className="py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        file.health === 'on-track' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                        file.health === 'needs-attention' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        file.health === 'at-risk' ? 'bg-red-50 text-red-700 border border-red-100' :
                        'bg-amber-50 text-amber-700 border border-amber-200 font-bold'
                      }`}>
                        {file.health}
                      </span>
                    </td>
                    <td className="py-4 text-slate-600 font-medium">{file.ownerName}</td>
                    <td className="py-4 pr-6 text-right text-slate-400 font-medium">
                      {new Date(file.lastMeaningfulActivityAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
