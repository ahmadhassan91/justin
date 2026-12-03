"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { UserRole } from "@/types/domain";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

interface RoleContextType {
  role: UserRole;
  changeRole: (newRole: UserRole) => void;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export const RoleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  
  // Default to management
  const [role, setRole] = useState<UserRole>("management");

  useEffect(() => {
    // 1. Check URL query param first
    const urlRole = searchParams.get("role") as UserRole;
    const validRoles: UserRole[] = ["management", "loan-officer", "processor", "underwriter"];
    
    if (urlRole && validRoles.includes(urlRole)) {
      setRole(urlRole);
      localStorage.setItem("mortgageops_role", urlRole);
      return;
    }

    // 2. Check localStorage
    if (typeof window !== "undefined") {
      const storedRole = localStorage.getItem("mortgageops_role") as UserRole;
      if (storedRole && validRoles.includes(storedRole)) {
        setRole(storedRole);
        // Sync URL query if in dashboard or other role-aware pages
        if (pathname === "/dashboard" || pathname === "/pipeline" || pathname === "/compliance" || pathname === "/ai-operations") {
          const params = new URLSearchParams(searchParams.toString());
          params.set("role", storedRole);
          router.replace(`${pathname}?${params.toString()}`);
        }
      }
    }
  }, [searchParams, pathname, router]);

  const changeRole = (newRole: UserRole) => {
    setRole(newRole);
    localStorage.setItem("mortgageops_role", newRole);
    
    // Update the URL query parameter
    const params = new URLSearchParams(searchParams.toString());
    params.set("role", newRole);
    
    // Open the dashboard after choosing an operations role
    if (pathname === "/operations-demo") {
      router.push(`/dashboard?role=${newRole}`);
    } else {
      router.push(`${pathname}?${params.toString()}`);
    }
  };

  return (
    <RoleContext.Provider value={{ role, changeRole }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return context;
};
