"use client";

import { useState, useEffect, useRef } from "react";
import {
  Bell,
  Search,
  Menu,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  Package,
  Tag,
  ShoppingBag,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { notificationsApi, type ApiNotification } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

interface NavbarProps {
  onMenuClick?: () => void;
  onToggleCollapse?: () => void;
  isCollapsed?: boolean;
  title?: string;
}

export default function Navbar({
  onMenuClick,
  onToggleCollapse,
  isCollapsed = false,
  title = "Dashboard",
}: NavbarProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState<ApiNotification[]>([]);
  const [adminName, setAdminName] = useState("Admin");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const handleNotificationClick = async (notif: ApiNotification) => {
    setDropdownOpen(false);
    if (!notif.read) {
      setRecentNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await notificationsApi.markAsRead(notif.id);
      } catch {}
    }
    let target = notif.link || "/admin/notifications";
    if (target.startsWith("/orders")) {
      target = `/admin${target}`;
    }
    router.push(target);
  };

  // Fetch unread count & recent notifications
  const loadNotifications = async () => {
    try {
      const countRes = await notificationsApi.getUnreadCount();
      if (countRes.success) {
        setUnreadCount(countRes.unread_count);
      }
      const listRes = await notificationsApi.getAll({ limit: 4 });
      if (listRes.success && listRes.data) {
        setRecentNotifications(listRes.data);
      }
    } catch {
      // Ignore background fetch failure
    }
  };

  useEffect(() => {
    const u = getCurrentUser();
    if (u?.name) setAdminName(u.name);
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000); // 30s poll
    return () => clearInterval(interval);
  }, []);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const getIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "order":
        return <ShoppingBag className="w-4 h-4 text-blue-600" />;
      case "delivery":
        return <Package className="w-4 h-4 text-emerald-600" />;
      case "promo":
        return <Tag className="w-4 h-4 text-slate-600" />;
      default:
        return <Bell className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 xl:px-8 bg-white/95 backdrop-blur-md border-b border-slate-200/85">
      {/* Left side */}
      <div className="flex items-center gap-2.5">
        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-700 lg:hidden transition-colors cursor-pointer"
        >
          <Menu size={19} />
        </button>

        {/* Desktop Collapse Button */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:flex p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
        >
          {isCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>

        <h1 className="text-base font-bold tracking-tight text-slate-900 hidden sm:block">
          {title}
        </h1>
      </div>

      {/* Search */}
      <search className="hidden md:flex items-center max-w-md w-full mx-4">
        <div className="relative w-full">
          <label htmlFor="admin-header-search" className="sr-only">
            Search orders, products, and customers
          </label>
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            id="admin-header-search"
            type="search"
            spellCheck={false}
            placeholder="Search orders, products, customers…"
            className="w-full pl-9.5 pr-4 py-2 text-xs font-medium bg-slate-100/80 border border-slate-200/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/15 focus:border-blue-600 focus:bg-white transition-colors"
          />
        </div>
      </search>

      {/* Right side */}
      <div className="flex items-center gap-2">
        <Link
          href="/"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 text-xs font-bold transition-colors"
        >
          <ShoppingBag size={14} className="text-blue-600" />
          Storefront
        </Link>

        {/* Notifications Popover Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            aria-label="Notifications"
            aria-expanded={dropdownOpen}
            className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Bell size={19} className="text-slate-600" />
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 flex items-center justify-center min-w-[17px] h-[17px] px-1 text-[10px] font-bold tabular-nums text-white bg-blue-600 rounded-full border-2 border-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200/85 py-2 z-50 animate-fade-rise">
              <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900 text-xs">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="bg-blue-50 text-blue-700 text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <Link
                  href="/admin/notifications"
                  onClick={() => setDropdownOpen(false)}
                  className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
                >
                  View all <ExternalLink size={12} />
                </Link>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {recentNotifications.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-xs">
                    No recent notifications
                  </div>
                ) : (
                  recentNotifications.map((notif) => (
                    <button
                      type="button"
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`w-full text-left p-3.5 hover:bg-slate-50 transition-colors flex gap-3 cursor-pointer ${
                        !notif.read ? "bg-blue-50/35" : ""
                      }`}
                    >
                      <div className="p-2 rounded-lg bg-slate-100 h-fit shrink-0">
                        {getIcon(notif.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <p className={`text-xs truncate ${!notif.read ? "text-slate-900 font-bold" : "text-slate-700 font-medium"}`}>
                            {notif.title}
                          </p>
                          {!notif.read && (
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-slate-100 bg-slate-50/60 rounded-b-2xl">
                <Link
                  href="/admin/notifications"
                  onClick={() => setDropdownOpen(false)}
                  className="block w-full py-2 text-center text-xs font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-colors"
                >
                  Manage All Notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        <Link
          href="/admin/profile"
          className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white">
            <User size={15} />
          </div>
          <span className="hidden sm:block text-xs font-bold text-slate-700 max-w-28 truncate">
            {adminName}
          </span>
        </Link>
      </div>
    </header>
  );
}
