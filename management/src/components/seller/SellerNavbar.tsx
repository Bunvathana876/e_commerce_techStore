"use client";

import { STOREFRONT_URL } from "@/lib/config";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Globe,
  ListFilter,
  Menu,
  PanelLeftOpen,
  Search,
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
  const [currentUser, setCurrentUser] = useState<{ name?: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    setCurrentUser(getCurrentUser());
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push("/seller/products");
  };

  const displayName = currentUser?.name || "Seller Partner";

  return (
    <header
      aria-label={title}
      className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 xl:px-7 bg-white border-b border-[#ECEDF2] gap-4 shrink-0"
    >
      {/* Left side */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="p-2 rounded-[10px] hover:bg-[#F6F7FA] text-[#374151] lg:hidden cursor-pointer"
          aria-label="Open mobile navigation menu"
        >
          <Menu size={19} aria-hidden="true" />
        </button>

        {isCollapsed && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex p-2 rounded-[10px] hover:bg-[#F6F7FA] text-[#525866] cursor-pointer"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen size={18} aria-hidden="true" />
          </button>
        )}

        <a
          href={STOREFRONT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[10px] text-[13px] font-medium text-[#374151] hover:bg-[#F6F7FA] transition-colors"
        >
          <Globe size={15} className="text-[#525866]" aria-hidden="true" />
          <span className="hidden sm:inline">English (United States)</span>
          <span className="sm:hidden">Storefront</span>
          <ChevronDown size={14} className="text-[#8C93A3]" aria-hidden="true" />
        </a>
      </div>

      {/* Center Search */}
      <form
        onSubmit={handleSearch}
        className="hidden md:flex items-center max-w-[360px] w-full mx-auto"
      >
        <div className="relative flex items-center w-full rounded-[12px] bg-[#F6F7FA] border border-[#EEEFF4] focus-within:bg-white focus-within:border-[#635BFF]/60 transition-colors">
          <Search
            className="ml-3.5 text-[#8C93A3] shrink-0"
            size={15}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search store products & orders..."
            aria-label="Search store products and orders"
            className="w-full px-2.5 py-2 text-[12.5px] bg-transparent text-[#14171F] placeholder:text-[#9CA3AF] focus:outline-none"
          />
          <Link
            href="/seller/products"
            aria-label="View store catalog"
            className="mr-3 text-[#6B7280] hover:text-[#14171F] shrink-0"
          >
            <ListFilter size={15} aria-hidden="true" />
          </Link>
        </div>
      </form>

      {/* Right side actions */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden sm:block text-right">
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-[13px] font-bold text-[#14171F]">
              {displayName}
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#E6F7EF] text-[#12A150] text-[10.5px] font-semibold">
              Active
            </span>
          </div>
          <p className="text-[10.5px] text-[#9CA3AF] mt-0.5">
            Merchant Operations, USD
          </p>
        </div>

        <Link
          href="/seller/store"
          aria-label={`Store profile (${displayName})`}
          className="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white transition-colors shadow-xs"
        >
          <span className="w-7 h-7 rounded-full bg-linear-to-br from-[#635BFF] to-[#8B83FF] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </span>
          <Menu size={14} className="text-white/85" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
