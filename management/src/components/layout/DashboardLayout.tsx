"use client";

import { useEffect, useState } from "react";
import Navbar from "./Navbar";
import AdminSidebar from "./AdminSidebar";

type Role = "admin" | "seller";

interface DashboardLayoutProps {
  children: React.ReactNode;
  role?: Role;
  title?: string;
}

export default function DashboardLayout({
  children,
  title = "Dashboard",
}: DashboardLayoutProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen]);

  return (
    <div className="flex h-dvh bg-[#EEF0F5] p-0 xl:p-2.5 overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#5B4FE9] focus:text-white focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      <div className="flex flex-1 bg-white xl:rounded-[24px] xl:border xl:border-[#E2E5EC] xl:shadow-[0_20px_60px_rgba(15,23,42,0.05)] overflow-hidden relative">
        {/* ========== Desktop Sidebar ========== */}
        <div className="hidden lg:flex shrink-0">
          <AdminSidebar
            isCollapsed={isCollapsed}
            onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
          />
        </div>

        {/* ========== Mobile Overlay ========== */}
        {isMobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-[#14171F]/35 backdrop-blur-[2px] lg:hidden"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* ========== Mobile Sidebar ========== */}
        <div
          className={`fixed inset-y-0 left-0 z-50 w-[252px] bg-[#F8F9FB] transform transition-transform duration-200 ease-out lg:hidden ${
            isMobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <AdminSidebar onNavigate={() => setIsMobileOpen(false)} />
        </div>

        {/* ========== Main Content Area ========== */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden bg-white">
          <Navbar
            title={title}
            onMenuClick={() => setIsMobileOpen(true)}
            onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
            isCollapsed={isCollapsed}
          />

          <main
            id="main-content"
            tabIndex={-1}
            className="zentra-scroll flex-1 bg-white px-4 py-5 md:px-6 xl:px-7 outline-none"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
