"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode } from "react";
import { cn } from "@/lib/utils"; // if you don't have cn, see note below
import { LogOut } from "lucide-react";
import { logout } from "@/lib/auth";

export type SidebarItem = {
  title: string;
  href: string;
  icon: ReactNode;
  badge?: string | number;
};

export type SidebarGroup = {
  label: string;
  items: SidebarItem[];
};

interface SidebarProps {
  groups: SidebarGroup[];
  title?: string;
  logo?: ReactNode;
  isCollapsed?: boolean;
  userName?: string;
  userRole?: string;
  onLogout?: () => void;
}

export default function Sidebar({
  groups,
  title = "MyMarketplace",
  logo,
  isCollapsed = false,
  userName = "Admin",
  userRole = "Super Admin",
  onLogout,
}: SidebarProps) {
  // 1. Hooks MUST be inside the component!
  const pathname = usePathname();
  const router = useRouter(); 

  // 2. Moved the logout logic inside so it can access the router
  const handleLogout = () => {
    // If the parent provided a custom onLogout prop, run that
    if (onLogout) {
      onLogout();
    } else {
      // Otherwise use the default logout logic
      logout();
      router.replace("/login");
    }
  };

  return (
    <aside
      aria-label={title}
      className={cn(
        "flex flex-col h-full bg-slate-950 text-white border-r border-slate-800/90 transition-[width] duration-200",
        isCollapsed ? "w-18" : "w-64"
      )}
    >
      {/* ========== Logo ========== */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-slate-800/90 shrink-0">
        {logo ? (
          logo
        ) : (
          <div className="w-8.5 h-8.5 rounded-lg bg-blue-600 flex items-center justify-center text-white text-sm font-extrabold shrink-0">
            BP
          </div>
        )}
        {!isCollapsed && (
          <span className="font-bold text-white text-sm truncate tracking-tight">
            {title}
          </span>
        )}
      </div>

      {/* ========== Navigation ========== */}
      <nav aria-label={`${title} navigation`} className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {groups.map((group) => (
          <div key={group.label}>
            {/* Group Label */}
            {!isCollapsed && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-500">
                {group.label}
              </p>
            )}

            {/* Group Items */}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCollapsed ? item.title : undefined}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] transition-colors duration-150",
                      isActive
                        ? "bg-white/[0.09] text-white font-semibold"
                        : "text-slate-400 font-medium hover:bg-white/[0.05] hover:text-slate-100",
                      isCollapsed && "justify-center px-0"
                    )}
                  >
                    {/* Active left bar */}
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-blue-400 rounded-r-full" />
                    )}

                    <span
                      className={cn(
                        "shrink-0 w-4.5 h-4.5 flex items-center justify-center",
                        isActive ? "text-blue-400" : "text-slate-400 group-hover:text-slate-200"
                      )}
                    >
                      {item.icon}
                    </span>

                    {!isCollapsed && (
                      <>
                        <span className="truncate">{item.title}</span>
                        {item.badge !== undefined && (
                          <span
                            className={cn(
                              "ml-auto text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md",
                              isActive
                                ? "bg-blue-500/20 text-blue-200"
                                : "bg-white/[0.08] text-slate-300"
                            )}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* ========== Footer (User + Logout) ========== */}
      <div className="border-t border-slate-800/90 p-2.5 shrink-0 space-y-1">
        {/* User */}
        <Link
          href="/admin/profile"
          className={cn(
            "flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/[0.06] transition-colors",
            isCollapsed && "justify-center"
          )}
        >
          <div className="w-8.5 h-8.5 rounded-lg bg-slate-800 border border-white/10 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {userName.charAt(0).toUpperCase()}
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {userName}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{userRole}</p>
            </div>
          )}
        </Link>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer",
            isCollapsed && "justify-center px-0"
          )}
        >
          <LogOut size={16} />
          {!isCollapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}
