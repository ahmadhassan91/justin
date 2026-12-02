"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./sidebar";
import Header from "./header";

interface AppLayoutWrapperProps {
  children: React.ReactNode;
}

export default function AppLayoutWrapper({ children }: AppLayoutWrapperProps) {
  const pathname = usePathname();

  // Pages that do not get the application shell
  const isDemoPortal = pathname === "/demo" || pathname === "/" || pathname === "/pos" || pathname.startsWith("/pos/");

  if (isDemoPortal) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex bg-[#f5f6f0]">
      {/* Navigation Sidebar */}
      <Sidebar />

      {/* Main Container */}
      <div className="flex-1 pl-64 flex flex-col min-h-screen">
        {/* Top Control Bar */}
        <Header />

        {/* Dynamic Content Body */}
        <main className="flex-grow pt-16 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
