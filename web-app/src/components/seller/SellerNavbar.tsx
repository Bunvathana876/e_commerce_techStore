"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShoppingBag,
  Store,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

interface SellerNavbarProps {
  onMenuClick?: () => void;
  onToggleCollapse?: () => void;
  isCollapsed?: boolean;
  title?: string;
}

export default function SellerNavbar({
  onMenuClick,
  onToggleCollapse,
  isCollapsed = false,
  title = "Seller Dashboard",
}: SellerNavbarProps) {
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    setCurrentUser(getCurrentUser());
  }, []);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 xl:px-8 bg-white/95 backdrop-blur-md border-b border-slate-200/85">
      {/* Left side */}
      <div className="flex items-center gap-2.5">
        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={onMenuClick}
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-700 lg:hidden transition-colors cursor-pointer"
          aria-label="Open mobile navigation menu"
        >
          <Menu size={19} />
        </button>

        {/* Desktop Collapse Button */}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>

        <div>
          <h1 className="text-base font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="text-[11px] font-medium text-slate-500 hidden sm:block">
            Merchant & Vendor Operations
          </p>
        </div>
      </div>

      {/* Right side actions */}
      <div className="flex items-center gap-2.5">
        {/* Storefront Link */}
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
        >
          <ShoppingBag size={14} className="text-blue-600" />
          Storefront
        </Link>

        {/* Status Badge */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Active merchant</span>
        </div>

        {/* Seller Profile Pill */}
        <div className="flex items-center gap-2 pl-1.5">
          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white text-xs font-bold">
            <Store size={14} />
          </div>
          <div className="hidden sm:block text-left">
            <span className="block text-xs font-bold text-slate-900 leading-tight">
              {currentUser?.name || "Seller Partner"}
            </span>
            <span className="block text-[10px] font-medium text-slate-400">
              Partner store
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
