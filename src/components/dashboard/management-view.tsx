"use client";

import React from "react";
import { DashboardData, MortgageFile } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import { useRouter } from "next/navigation";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from "recharts";
import { 
  TrendingUp, 
  AlertTriangle, 
  Clock, 
  Layers, 
  Users, 
  Play, 
  Calendar, 
  RefreshCw, 
  Download,
  Sparkles,
  ArrowRight,
  FlameKindling
} from "lucide-react";

interface ManagementViewProps {
  data: DashboardData;
  refresh: () => void;
}

export default function ManagementView({ data, refresh }: ManagementViewProps) {
  const router = useRouter();
  const [recentStagnantFiles, setRecentStagnantFiles] = React.useState<MortgageFile[]>([]);

  React.useEffect(() => {
    const fetchStagnant = async () => {
      const repo = getRepository();
      const files = await repo.getFiles({ health: "stagnant" });
      setRecentStagnantFiles(files.slice(0, 5)); // show top 5 stagnant files
    };
    fetchStagnant();
  }, []);

  const formatCurrency = (val: number) => {
    if (val >= 1000000) {
      return `$${(val / 1000000).toFixed(1)}M`;
    }
    return `$${(val / 1000).toFixed(0)}k`;
  };

  const handleRowClick = (fileId: string) => {
    router.push(`/files/${fileId}?role=management`);
  };

  const handleKpiClick = (type: "stagnant" | "at-risk") => {
    router.push(`/pipeline?role=management&health=${type}`);
  };

  // Setup charting data
  const chartData = data.stageAging.map(item => ({
    name: item.stage.replace("-", " ").split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" "),
    days: item.avgDays,
    target: item.targetDays,
  }));

  return (
    <div className="space-y-8">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Mortgage Operations Overview</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time visibility across active mortgage files, teams, bottlenecks, and operational risk.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Updated just now
          </div>
          <button 
            onClick={refresh}
            className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition cursor-pointer"
            title="Refresh Dashboard Data"
          >
            <RefreshCw className="w-4 h-4 text-slate-500" />
          </button>
          <button 
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            title="Export Reports (Demo Only)"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* KPI 1: Active Files */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Files</span>
            <Layers className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">{data.kpis.activeFiles}</span>
            <p className="text-[10px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
              <span>+8 this month</span>
            </p>
          </div>
        </div>

        {/* KPI 2: Active Loan Volume */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Volume</span>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">{formatCurrency(data.kpis.activeLoanVolume)}</span>
            <p className="text-[10px] text-slate-500 font-semibold mt-1">Across all open files</p>
          </div>
        </div>

        {/* KPI 3: At-Risk Files */}
        <button 
          onClick={() => handleKpiClick("at-risk")}
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-red-300 shadow-sm flex flex-col justify-between text-left group transition duration-150 cursor-pointer"
        >
          <div className="flex justify-between items-start w-full">
            <span className="text-xs font-semibold text-slate-400 group-hover:text-slate-500 uppercase tracking-wider">At Risk Files</span>
            <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-red-600 tracking-tight">{data.kpis.atRiskFiles}</span>
            <p className="text-[10px] text-red-500 font-semibold mt-1">5 require intervention today</p>
          </div>
        </button>

        {/* KPI 4: Stagnant Files */}
        <button
          onClick={() => handleKpiClick("stagnant")}
          className="bg-white p-5 rounded-xl border border-slate-200 hover:border-amber-300 shadow-sm flex flex-col justify-between text-left group transition duration-150 cursor-pointer"
        >
          <div className="flex justify-between items-start w-full">
            <span className="text-xs font-semibold text-slate-400 group-hover:text-slate-500 uppercase tracking-wider">Stagnant Files</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-amber-600 tracking-tight">{data.kpis.stagnantFiles}</span>
            <p className="text-[10px] text-amber-500 font-semibold mt-1">No activity in 5+ days</p>
          </div>
        </button>

        {/* KPI 5: Avg Cycle Time */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Avg Cycle Time</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">{data.kpis.avgCycleTime} days</span>
            <p className="text-[10px] text-emerald-600 font-semibold mt-1">2.1 days faster than last period</p>
          </div>
        </div>

        {/* KPI 6: Tasks Overdue */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tasks Overdue</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">{data.kpis.tasksOverdue}</span>
            <p className="text-[10px] text-slate-500 font-semibold mt-1">Across 7 team members</p>
          </div>
        </div>
      </div>

      {/* AI Management Brief Card (Full Width) */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 rounded-2xl border border-indigo-900/50 shadow-md p-6 text-white relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
        
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-500/20 text-[10px] font-bold text-indigo-300 border border-indigo-500/30 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-indigo-400" />
              AI Management Brief
            </div>
            <p className="text-base md:text-lg font-medium leading-relaxed text-slate-100">
              Nine files are currently stagnant. Document collection is the largest source of delay, accounting for <span className="text-indigo-300 font-bold">44% of active bottlenecks</span>. The processing team has five files with overdue handoffs. Three files should be reviewed today because they combine high loan value with prolonged inactivity.
            </p>
            <div className="text-[11px] text-slate-400 italic">
              AI-generated insight · Human review required before operational execution
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 self-start md:self-auto min-w-max">
            <button
              onClick={() => handleKpiClick("stagnant")}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
            >
              View 9 Stagnant Files
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => router.push(`/ai-operations?role=management`)}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-white/10 hover:bg-white/15 text-slate-200 rounded-lg text-xs font-bold transition border border-white/10 cursor-pointer"
            >
              View Bottleneck Analysis
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Pipeline and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Section A: Pipeline Distribution (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-bold text-slate-900 text-base">Pipeline Distribution</h2>
            <span className="text-xs text-slate-400">Total Active Volume: {formatCurrency(data.kpis.activeLoanVolume)}</span>
          </div>

          <div className="space-y-4">
            {/* Visual stacked horizontal progress bar */}
            <div className="h-6 rounded-full overflow-hidden flex bg-slate-100 border border-slate-200">
              {data.pipelineDistribution.map((item, index) => {
                const totalCount = data.pipelineDistribution.reduce((acc, curr) => acc + curr.count, 0);
                const percent = totalCount > 0 ? (item.count / totalCount) * 100 : 0;
                
                // Color array
                const colors = [
                  "bg-slate-300",  // application-started
                  "bg-amber-400",  // documents-pending
                  "bg-blue-400",   // processing
                  "bg-violet-400", // underwriting
                  "bg-indigo-500", // conditions
                  "bg-emerald-500",// approved
                  "bg-emerald-600" // closing
                ];
                
                if (percent === 0) return null;
                
                return (
                  <div
                    key={item.stage}
                    style={{ width: `${percent}%` }}
                    className={`${colors[index % colors.length]} h-full`}
                    title={`${item.stage.replace("-", " ")}: ${item.count} files (${percent.toFixed(0)}%)`}
                  />
                );
              })}
            </div>

            {/* Pipeline Stage Labels Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {data.pipelineDistribution.map((item, index) => {
                const colors = [
                  "bg-slate-300",
                  "bg-amber-400",
                  "bg-blue-400",
                  "bg-violet-400",
                  "bg-indigo-500",
                  "bg-emerald-500",
                  "bg-emerald-600"
                ];

                return (
                  <div 
                    key={item.stage} 
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-between hover:border-slate-300 transition cursor-pointer"
                    onClick={() => router.push(`/pipeline?role=management&stage=${item.stage}`)}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${colors[index % colors.length]}`} />
                      <span className="text-[11px] font-bold text-slate-500 capitalize leading-none">
                        {item.stage.replace("-", " ")}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-lg font-extrabold text-slate-800 leading-none">{item.count}</span>
                      <span className="text-xs font-semibold text-slate-500">{formatCurrency(item.volume)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section F: Recent Escalations (1/3 width) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="font-bold text-slate-900 text-base">Recent Escalations</h2>
            <FlameKindling className="w-4 h-4 text-red-500" />
          </div>

          <div className="space-y-4 flex-grow overflow-y-auto">
            {data.recentEscalations.map((item) => (
              <div 
                key={item.id} 
                className="group border-l-4 border-amber-400 pl-3 py-1 space-y-1 hover:bg-slate-50 transition cursor-pointer rounded-r"
                onClick={() => handleRowClick(item.fileId)}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">{item.fileId}</span>
                  <span className="text-[10px] text-slate-400">{new Date(item.occurredAt).toLocaleDateString()}</span>
                </div>
                <p className="text-xs font-semibold text-slate-700">{item.borrowerName}</p>
                <p className="text-[11px] text-slate-500 leading-relaxed truncate">{item.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Stagnation Aging Table and Team Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Section C: Stage Aging Chart (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="font-bold text-slate-900 text-base">Average Days in Lifecycle Stages</h2>
            <span className="text-xs text-slate-400">Target limit is 4.0 days</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748b", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0f172a", borderRadius: "8px", border: "none", color: "#fff" }}
                  labelStyle={{ fontWeight: "bold", fontSize: 12 }}
                  itemStyle={{ fontSize: 11 }}
                />
                <Bar dataKey="days" radius={[4, 4, 0, 0]} barSize={35}>
                  {chartData.map((entry, index) => {
                    const isExceeded = entry.days > entry.target;
                    return (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={isExceeded ? "#ef4444" : "#4f46e5"} 
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Section D: Team Workload (1/3 width) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="font-bold text-slate-900 text-base">Operations Workload</h2>
            <span className="text-xs text-slate-400">Capacity distribution</span>
          </div>

          <div className="space-y-3 flex-grow overflow-y-auto">
            {data.teamWorkload.map((member) => {
              const badgeColors = {
                Balanced: "bg-emerald-50 text-emerald-700 border-emerald-100",
                High: "bg-amber-50 text-amber-700 border-amber-100",
                "Over Capacity": "bg-red-50 text-red-700 border-red-100"
              };

              return (
                <div key={member.name} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg transition border border-transparent hover:border-slate-100">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-800">{member.name}</span>
                    <span className="text-[10px] text-slate-400">{member.role}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end text-right">
                      <span className="text-xs font-extrabold text-slate-800">{member.activeFiles} files</span>
                      {member.overdueTasks > 0 && (
                        <span className="text-[9px] font-bold text-red-500">{member.overdueTasks} overdue</span>
                      )}
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase ${badgeColors[member.status]}`}>
                      {member.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section B: Files Requiring Attention Table (Maria Rodriguez as top row) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <h2 className="font-bold text-slate-900 text-base">Files Requiring Attention</h2>
          <span className="text-xs text-slate-500 font-medium">Prioritized by delay and loan amount</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <th className="pb-3 pl-2">Borrower</th>
                <th className="pb-3">File ID</th>
                <th className="pb-3">Stage</th>
                <th className="pb-3">Health</th>
                <th className="pb-3">Days in Stage</th>
                <th className="pb-3">Assigned Owner</th>
                <th className="pb-3">Primary Blocker</th>
                <th className="pb-3 pr-2">Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {recentStagnantFiles.map((file) => (
                <tr 
                  key={file.id} 
                  onClick={() => handleRowClick(file.id)}
                  className="border-b border-slate-100 hover:bg-slate-50 transition cursor-pointer group"
                >
                  <td className="py-3.5 pl-2 font-bold text-slate-800 group-hover:text-indigo-600">
                    {file.borrowerName}
                  </td>
                  <td className="py-3.5 font-semibold text-slate-500">{file.id}</td>
                  <td className="py-3.5 capitalize font-medium text-slate-600">{file.stage.replace("-", " ")}</td>
                  <td className="py-3.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      file.health === 'stagnant' 
                        ? 'bg-amber-50 text-amber-700 border border-amber-100'
                        : 'bg-red-50 text-red-700 border border-red-100'
                    }`}>
                      {file.health}
                    </span>
                  </td>
                  <td className="py-3.5 font-bold text-slate-800 pl-4">{file.daysInStage} days</td>
                  <td className="py-3.5 font-semibold text-slate-600">{file.ownerName}</td>
                  <td className="py-3.5 text-slate-500 max-w-[150px] truncate" title={file.primaryBlocker}>
                    {file.primaryBlocker || "None"}
                  </td>
                  <td className="py-3.5 pr-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 group-hover:text-indigo-700">
                      {file.nextAction}
                      <Play className="w-2.5 h-2.5 fill-indigo-600 group-hover:fill-indigo-700 text-indigo-600" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
