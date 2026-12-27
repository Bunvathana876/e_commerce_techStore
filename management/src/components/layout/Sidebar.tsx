"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  Gift,
  ListIndentDecrease,
  ListIndentIncrease,
  LogOut,
  Sparkles,
  Sun,
  UserCircle2,
} from "lucide-react";
import { logoutFromServer } from "@/lib/auth";

export type SidebarItem = {
  title: string;
  href: string;
  icon: ReactNode;
  badge?: string | number;
  disabled?: boolean;
  external?: boolean;
};

export type SidebarGroup = {
  label: string;
  items: SidebarItem[];
};

export interface SidebarQuickStep {
  title: string;
  description: string;
  href: string;
}

interface SidebarProps {
  groups: SidebarGroup[];
  title?: string;
  subtitle?: string;
  logo?: ReactNode;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  userName?: string;
  userRole?: string;
  profileHref?: string;
  quickSteps?: SidebarQuickStep[];
  onLogout?: () => void;
}

const DEFAULT_STEPS: SidebarQuickStep[] = [
  {
    title: "Catalog Setup",
    description: "Review products, pricing, and category allocation in your catalog",
    href: "/admin/products",
  },
  {
    title: "Live Fulfillment",
    description: "Inspect incoming customer orders and update delivery statuses",
    href: "/admin/orders",
  },
  {
    title: "POS Register",
    description: "Open the cashier terminal for walk-in checkout and receipts",
    href: "/admin/pos",
  },
  {
    title: "Store Insights",
    description: "Check conversion rates and period revenue performance",
    href: "/admin/analytics",
  },
];

export default function Sidebar({
  groups,
  title = "Blue Panda",
  logo,
  isCollapsed = false,
  onToggleCollapse,
  onNavigate,
  userName = "Admin",
  userRole = "Administrator",
  profileHref = "/admin/profile",
  quickSteps = DEFAULT_STEPS,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const filterInputRef = useRef<HTMLInputElement>(null);

  const [navFilter, setNavFilter] = useState("");
  const [stepIndex, setStepIndex] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const [highContrastBorders, setHighContrastBorders] = useState(false);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (!isCollapsed && filterInputRef.current) {
          e.preventDefault();
          filterInputRef.current.focus();
        }
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [isCollapsed]);

  const filteredGroups = useMemo(() => {
    const q = navFilter.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            group.label.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, navFilter]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const firstMatch = filteredGroups[0]?.items.find((item) => !item.disabled);
    if (firstMatch) {
      setNavFilter("");
      onNavigate?.();
      router.push(firstMatch.href);
    }
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      void logoutFromServer();
      router.replace("/login");
    }
  };

  const toggleSurfaceContrast = () => {
    const next = !highContrastBorders;
    setHighContrastBorders(next);
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty(
        "--border-hairline",
        next ? "#d8dce6" : "#ecedf2"
      );
    }
  };

  const activeStep = quickSteps[stepIndex % quickSteps.length];

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-[#F8F9FB] text-[#14171F] border-r border-[#ECEDF2] transition-[width] duration-200 ease-out select-none print:hidden",
        isCollapsed ? "w-[72px]" : "w-[248px]"
      )}
    >
      {/* ========== Brand Header ========== */}
      <div
        className={cn(
          "flex items-center h-16 px-4 shrink-0",
          isCollapsed ? "justify-center" : "justify-between"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {logo ? (
            logo
          ) : (
            <div className="w-7 h-7 rounded-full bg-white border border-[#E4E7EE] flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
              <img
                src="/images/logo_panda_blue.png"
                alt=""
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          )}
          {!isCollapsed && (
            <span className="font-bold text-[#14171F] text-[15.5px] truncate tracking-[-0.02em]">
              {title}
            </span>
          )}
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "p-1.5 rounded-lg text-[#6B7280] hover:text-[#14171F] hover:bg-[#ECEEF4] cursor-pointer",
              isCollapsed && "hidden"
            )}
          >
            <ListIndentDecrease size={17} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* ========== Quick Jump Input (Zentra Pill Slot) ========== */}
      {!isCollapsed ? (
        <div className="px-3.5 pb-3">
          <form
            onSubmit={handleFilterSubmit}
            className="flex items-center gap-2 px-3 py-2 rounded-[12px] bg-white border border-[#E7E8F2] shadow-[0_3px_14px_rgba(99,91,255,0.07)] focus-within:border-[#635BFF]/60 transition-colors"
          >
            <Sparkles
              size={14}
              className="text-[#635BFF] shrink-0"
              aria-hidden="true"
            />
            <input
              ref={filterInputRef}
              type="text"
              value={navFilter}
              onChange={(e) => setNavFilter(e.target.value)}
              placeholder="Quick jump..."
              aria-label="Filter sidebar navigation"
              className="w-full min-w-0 bg-transparent text-[12.5px] font-medium text-[#14171F] placeholder:text-[#6B7280] focus:outline-none"
            />
            <kbd className="text-[11px] font-medium text-[#9CA3AF] shrink-0 font-sans">
              ⌘K
            </kbd>
          </form>
        </div>
      ) : (
        onToggleCollapse && (
          <div className="px-3 pb-2 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="w-10 h-10 rounded-[12px] bg-white border border-[#E7E8F2] text-[#6B7280] hover:text-[#14171F] flex items-center justify-center shadow-2xs cursor-pointer"
            >
              <ListIndentIncrease size={16} aria-hidden="true" />
            </button>
          </div>
        )
      )}

      {/* ========== Navigation ========== */}
      <nav
        aria-label="Sidebar"
        className="zentra-scroll flex-1 py-2 px-3 space-y-5"
      >
        {filteredGroups.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <p className="px-2.5 mb-2 text-[10.5px] font-semibold text-[#9CA3AF] uppercase tracking-[0.07em]">
                {group.label}
              </p>
            )}

            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isExactRoot =
                  item.href === "/seller" || item.href === "/admin/dashboard";
                const isActive =
                  !item.disabled &&
                  !item.external &&
                  (pathname === item.href ||
                    (!isExactRoot && pathname.startsWith(item.href + "/")));

                if (item.disabled) {
                  return (
                    <div
                      key={item.href}
                      title={
                        isCollapsed
                          ? `${item.title} (${item.badge || "Unavailable"})`
                          : undefined
                      }
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-[11px] text-[13px] font-medium text-[#9CA3AF] opacity-65 cursor-not-allowed",
                        isCollapsed && "justify-center px-0"
                      )}
                    >
                      <span className="shrink-0 w-[18px] h-[18px] flex items-center justify-center">
                        {item.icon}
                      </span>
                      {!isCollapsed && (
                        <>
                          <span className="truncate">{item.title}</span>
                          {item.badge !== undefined && (
                            <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#ECEEF4] text-[#6B7280]">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    aria-current={isActive ? "page" : undefined}
                    title={isCollapsed ? item.title : undefined}
                    className={cn(
                      "group relative flex items-center gap-2.5 px-3 py-2.5 rounded-[11px] text-[13px] font-medium transition-colors",
                      isActive
                        ? "bg-linear-to-r from-[#5B4FE9] via-[#635BFF] to-[#6E63FF] text-white shadow-[0_6px_16px_-2px_rgba(91,79,233,0.34)]"
                        : "text-[#525866] hover:bg-[#ECEEF4]/85 hover:text-[#14171F]",
                      isCollapsed && "justify-center px-0"
                    )}
                  >
                    <span
                      className={cn(
                        "shrink-0 w-[18px] h-[18px] flex items-center justify-center",
                        isActive
                          ? "text-white"
                          : "text-[#6B7280] group-hover:text-[#14171F]"
                      )}
                    >
                      {item.icon}
                    </span>

                    {!isCollapsed && (
                      <>
                        <span className="truncate">{item.title}</span>
                        {item.badge !== undefined ? (
                          <span
                            className={cn(
                              "ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums",
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-[#EFEFFD] text-[#5B4FE9]"
                            )}
                          >
                            {item.badge}
                          </span>
                        ) : isActive ? (
                          <span
                            aria-hidden="true"
                            className="ml-auto w-1.5 h-1.5 rounded-full bg-white shrink-0"
                          />
                        ) : null}
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* ========== Quick Guide Card (Zentra Bottom-Left Card) ========== */}
      {!isCollapsed && showGuide && activeStep && (
        <div className="px-3 pt-2 pb-1 shrink-0">
          <div className="relative rounded-[16px] bg-linear-to-tr from-white via-white to-[#F2ECFF] border border-[#E8EAF2] p-3.5 shadow-[0_3px_12px_rgba(16,24,40,0.03)] overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12.5px] font-bold text-[#14171F] leading-snug pt-1">
                {activeStep.title}
              </p>
              <div className="w-8 h-8 rounded-[10px] bg-linear-to-br from-[#F3EFFE] to-[#FCE7F3] border border-white flex items-center justify-center text-[#5B4FE9] shrink-0 shadow-2xs">
                <Gift size={15} aria-hidden="true" />
              </div>
            </div>
            <p className="text-[11px] text-[#8C93A3] leading-relaxed mt-1 line-clamp-2">
              {activeStep.description}
            </p>

            <div className="flex items-center justify-between gap-1.5 mt-3">
              <div className="flex items-center gap-1">
                {quickSteps.map((_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      "w-1.5 h-1.5 rounded-full transition-colors",
                      idx <= stepIndex % quickSteps.length
                        ? "bg-[#F5841F]"
                        : "bg-[#E5E7EB]"
                    )}
                  />
                ))}
                <span className="text-[10.5px] font-semibold text-[#374151] ml-1 tabular-nums">
                  {(stepIndex % quickSteps.length) + 1} of {quickSteps.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="text-[11px] font-medium text-[#8C93A3] hover:text-[#374151] cursor-pointer"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = activeStep.href;
                    setStepIndex((prev) => (prev + 1) % quickSteps.length);
                    onNavigate?.();
                    router.push(target);
                  }}
                  className="px-2.5 py-1 rounded-[8px] bg-[#5B4FE9] hover:bg-[#4E43DC] text-white text-[11px] font-semibold shadow-2xs cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========== Bottom Utility Links & Light Surface Switch ========== */}
      <div className="px-3 py-2.5 border-t border-[#ECEDF2] shrink-0 space-y-0.5">
        <Link
          href={profileHref}
          onClick={onNavigate}
          title={isCollapsed ? `${userName} (${userRole})` : undefined}
          className={cn(
            "flex items-center gap-2.5 px-3 py-2 rounded-[11px] text-[12.5px] font-medium text-[#525866] hover:bg-[#ECEEF4]/85 hover:text-[#14171F] transition-colors",
            isCollapsed && "justify-center px-0"
          )}
        >
          <UserCircle2 size={17} className="text-[#6B7280] shrink-0" aria-hidden="true" />
          {!isCollapsed && (
            <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
              <span className="truncate">{userName}</span>
              <span className="text-[10.5px] text-[#9CA3AF] truncate">
                {userRole}
              </span>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          title={isCollapsed ? "Sign Out" : undefined}
          className={cn(
            "w-full flex items-center gap-2.5 px-3 py-2 rounded-[11px] text-[12.5px] font-medium text-[#525866] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer",
            isCollapsed && "justify-center px-0"
          )}
        >
          <LogOut size={17} className="text-[#6B7280] shrink-0" aria-hidden="true" />
          {!isCollapsed && <span>Sign Out</span>}
        </button>

        {!isCollapsed && (
          <div className="flex items-center justify-between px-3 pt-1.5 pb-0.5 text-[12.5px] font-medium text-[#374151]">
            <span className="flex items-center gap-2.5">
              <Sun size={16} className="text-[#6B7280]" aria-hidden="true" />
              <span>Light Mode</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={!highContrastBorders}
              aria-label="Toggle soft surface borders"
              onClick={toggleSurfaceContrast}
              className={cn(
                "w-9 h-5 rounded-full p-0.5 transition-colors flex items-center cursor-pointer border",
                !highContrastBorders
                  ? "bg-[#E9EBF2] border-[#DDE0EA] justify-start"
                  : "bg-[#5B4FE9] border-[#5B4FE9] justify-end"
              )}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs block" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
