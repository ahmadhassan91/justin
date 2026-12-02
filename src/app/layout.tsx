import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { RoleProvider } from "@/context/RoleContext";
import AppLayoutWrapper from "@/components/app-shell/app-layout-wrapper";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MortgageOps AI — Intelligent Mortgage Operations Platform",
  description: "Intelligent visibility, workflow automation, and AI assistance across the mortgage pipeline. Fictional demo environment with synthetic data.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
        <Suspense fallback={<div className="flex h-screen items-center justify-center text-slate-500">Loading application...</div>}>
          <RoleProvider>
            <AppLayoutWrapper>
              {children}
            </AppLayoutWrapper>
          </RoleProvider>
        </Suspense>
      </body>
    </html>
  );
}
