"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, ReactNode } from "react";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Boxes,
  ShoppingCart,
  BarChart3,
  Store,
  Settings,
  ExternalLink,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getCurrentUser, logout } from "@/lib/auth";

export interface SellerNavItem {
  title: string;
  href: string;
  icon: ReactNode;
  disabled?: boolean;
  badge?: string;
  external?: boolean;
}

export interface SellerNavGroup {
  label: string;
  items: SellerNavItem[];
}

interface SellerSidebarProps {
  isCollapsed?: boolean;
  onNavigate?: () => void;
}

export default function SellerSidebar({
  isCollapsed = false,
  onNavigate,
}: SellerSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    setCurrentUser(getCurrentUser());
  }, []);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const navGroups: SellerNavGroup[] = [
    {
      label: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/seller",
          icon: <LayoutDashboard size={18} />,
        },
      ],
    },
    {
      label: "Catalog & Stock",
      items: [
        {
          title: "My Products",
          href: "/seller/products",
          icon: <Package size={18} />,
        },
        {
          title: "Add Product",
          href: "/seller/products/new",
          icon: <PlusCircle size={18} />,
          disabled: true,
          badge: "Phase C",
        },
        {
          title: "Inventory",
          href: "/seller/inventory",
          icon: <Boxes size={18} />,
          disabled: true,
          badge: "Phase C",
        },
      ],
    },
    {
      label: "Fulfillment & Insights",
      items: [
        {
          title: "Orders",
          href: "/seller/orders",
          icon: <ShoppingCart size={18} />,
          disabled: true,
          badge: "Phase C",
        },
        {
          title: "Sales Analytics",
          href: "/seller/analytics",
          icon: <BarChart3 size={18} />,
          disabled: true,
          badge: "Phase C",
        },
      ],
    },
    {
      label: "Storefront & Settings",
      items: [
        {
          title: "Store Profile",
          href: "/seller/store",
          icon: <Store size={18} />,
        },
        {
          title: "Settings",
          href: "/seller/settings",
          icon: <Settings size={18} />,
          disabled: true,
          badge: "Phase C",
        },
        {
          title: "Public Storefront",
          href: "/",
          icon: <ExternalLink size={18} />,
          external: true,
        },
      ],
    },
  ];

  return (
    <aside
      aria-label="Seller Center"
      className={cn(
        "flex flex-col h-full bg-slate-950 text-white border-r border-slate-800/90 transition-[width] duration-200",
        isCollapsed ? "w-18" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-slate-800/90 shrink-0">
        <div className="w-8.5 h-8.5 rounded-lg bg-blue-600 flex items-center justify-center text-white text-sm font-extrabold shrink-0">
          BP
        </div>
        {!isCollapsed && (
          <div className="min-w-0">
            <span className="font-bold text-white text-sm truncate tracking-tight block">
              Seller Center
            </span>
            <span className="text-[11px] font-medium text-slate-400 block">
              Blue Panda Partner
            </span>
          </div>
        )}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Seller navigation" className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold text-slate-500">
                {group.label}
              </p>
            )}

            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  !item.disabled &&
                  !item.external &&
                  (item.href === "/seller"
                    ? pathname === "/seller"
                    : pathname === item.href || pathname.startsWith(item.href + "/"));

                if (item.disabled) {
                  return (
                    <div
                      key={item.href}
                      title={isCollapsed ? `${item.title} (Available in Phase C)` : undefined}
                      aria-disabled="true"
                      className={cn(
                        "group relative flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium opacity-50 cursor-not-allowed select-none text-slate-500",
                        isCollapsed && "justify-center px-0"
                      )}
                    >
                      <span className="shrink-0 w-4.5 h-4.5 flex items-center justify-center">
                        {item.icon}
                      </span>
                      {!isCollapsed && (
                        <>
                          <span className="truncate">{item.title}</span>
                          {item.badge && (
                            <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-slate-700/60">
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
                        {item.badge && (
                          <span className="ml-auto text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-blue-500/20 text-blue-200">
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

      {/* Footer: User Details & Logout */}
      <div className="border-t border-slate-800/90 p-2.5 shrink-0 space-y-1">
        <div
          className={cn(
            "flex items-center gap-2.5 p-2 rounded-lg bg-white/[0.03]",
            isCollapsed && "justify-center"
          )}
        >
          <div className="w-8.5 h-8.5 rounded-lg bg-slate-800 border border-white/10 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {(currentUser?.name || "Seller").charAt(0).toUpperCase()}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                {currentUser?.name || "Seller Partner"}
                <ShieldCheck size={13} className="text-blue-400 shrink-0" />
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {currentUser?.email || "seller@bluepanda.com"}
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-2.5 px-3 h-9 rounded-lg text-[13px] font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer",
            isCollapsed && "justify-center px-0"
          )}
          title="Sign Out"
        >
          <LogOut size={16} />
          {!isCollapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}
