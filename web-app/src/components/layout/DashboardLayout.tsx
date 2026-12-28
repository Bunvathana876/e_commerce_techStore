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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileOpen]);

  const SidebarComponent = AdminSidebar;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* ========== Desktop Sidebar ========== */}
      <div className="hidden lg:flex">
        <SidebarComponent isCollapsed={isCollapsed} />
      </div>

      {/* ========== Mobile Overlay ========== */}
      {isMobileOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-xs lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* ========== Mobile Sidebar ========== */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-950 transition-transform duration-250 lg:hidden ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <SidebarComponent />
      </div>

      {/* ========== Main Content Area ========== */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <Navbar
          title={title}
          onMenuClick={() => setIsMobileOpen(true)}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
          isCollapsed={isCollapsed}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 xl:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
