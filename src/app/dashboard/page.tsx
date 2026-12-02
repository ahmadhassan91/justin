"use client";

import React, { useState, useEffect } from "react";
import { useRole } from "@/context/RoleContext";
import { DashboardData } from "@/types/domain";
import { getRepository } from "@/lib/data/repository";
import ManagementView from "@/components/dashboard/management-view";
import LoanOfficerView from "@/components/dashboard/loan-officer-view";
import ProcessorView from "@/components/dashboard/processor-view";
import UnderwriterView from "@/components/dashboard/underwriter-view";
import { Loader2 } from "lucide-react";

export default function DashboardPage() {
  const { role } = useRole();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const repo = getRepository();
      const result = await repo.getDashboardData(role);
      setData(result);
    } catch (e) {
      console.error("Failed to load dashboard data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [role]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <span className="text-sm font-semibold text-slate-500">Loading operations workspace...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 text-center">
        <p className="text-lg font-bold text-slate-700">Unable to load dashboard data</p>
        <button
          onClick={fetchDashboardData}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  switch (role) {
    case "management":
      return <ManagementView data={data} refresh={fetchDashboardData} />;
    case "loan-officer":
      return <LoanOfficerView data={data} refresh={fetchDashboardData} />;
    case "processor":
      return <ProcessorView data={data} refresh={fetchDashboardData} />;
    case "underwriter":
      return <UnderwriterView data={data} refresh={fetchDashboardData} />;
    default:
      return <ManagementView data={data} refresh={fetchDashboardData} />;
  }
}
