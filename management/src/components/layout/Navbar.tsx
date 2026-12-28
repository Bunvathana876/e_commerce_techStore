"use client";

import { STOREFRONT_URL } from "@/lib/config";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Bell,
  Search,
  Menu,
  PanelLeftOpen,
  Package,
  Sparkles,
  ShoppingBag,
  ExternalLink,
  Globe,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminCommandPalette from "./AdminCommandPalette";
import {
  notificationsApi,
  statsApi,
  type ApiNotification,
  type DashboardStats,
} from "@/lib/api";
import {
  getAccessToken,
  getCurrentUser,
  getCurrentUserId,
  getSessionEpoch,
} from "@/lib/auth";
import {
  isSameAdminNotificationSession,
  isUnreadPersonalAdminNotification,
  loadAdminFeed,
} from "@/lib/admin-notification-feed";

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
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [headerStats, setHeaderStats] = useState<DashboardStats | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [userName, setUserName] = useState("Admin");

  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const u = getCurrentUser();
    if (u?.name) setUserName(u.name);
    let active = true;
    statsApi
      .getOverview()
      .then((res) => {
        if (active && res?.data) setHeaderStats(res.data);
      })
      .catch(() => {
        // Optional header ticker metrics degrade gracefully when offline
      });
    return () => {
      active = false;
    };
  }, []);

  const handleNotificationClick = async (notif: ApiNotification) => {
    const sessionToken = getAccessToken();
    const sessionUserId = getCurrentUserId();
    if (notif.user_id !== null && notif.user_id !== sessionUserId) return;
    if (isUnreadPersonalAdminNotification(notif, sessionUserId ?? -1)) {
      try {
        await notificationsApi.markAsRead(notif.id);
        if (sessionToken !== getAccessToken() || sessionUserId !== getCurrentUserId()) return;
        await loadNotifications();
      } catch (error) {
        setNotificationError(
          error instanceof Error ? error.message : "Could not mark notification as read."
        );
        return;
      }
    }
    setDropdownOpen(false);
    let target = notif.link || "/admin/notifications";
    if (target.startsWith("/orders")) {
      target = `/admin${target}`;
    }
    router.push(target);
  };

  const loadNotifications = useCallback(async () => {
    const sessionToken = getAccessToken();
    const sessionUserId = getCurrentUserId();
    if (!sessionToken || sessionUserId === null) {
      setUnreadCount(0);
      setRecentNotifications([]);
      return;
    }
    const session = { epoch: getSessionEpoch(), token: sessionToken, userId: sessionUserId };
    const isSameSession = () =>
      isSameAdminNotificationSession(session, {
        epoch: getSessionEpoch(),
        token: getAccessToken(),
        userId: getCurrentUserId(),
      });
    try {
      const [countRes, feed] = await Promise.all([
        notificationsApi.getUnreadCount(),
        loadAdminFeed(() => notificationsApi.getAll({ limit: 4 }), sessionUserId),
      ]);
      if (!isSameSession()) return;
      if (!countRes.success || feed.status !== "ready") {
        throw new Error(
          feed.status === "error" ? feed.error : "Could not load notifications."
        );
      }
      setUnreadCount(countRes.unread_count);
      setRecentNotifications(
        feed.notifications.map((notification) =>
          notification.user_id === null ? { ...notification, read: true } : notification
        )
      );
      setNotificationError(null);
    } catch (error) {
      if (!isSameSession()) return;
      setUnreadCount(0);
      setRecentNotifications([]);
      setNotificationError(
        error instanceof Error ? error.message : "Could not load notifications."
      );
    }
  }, []);

  useEffect(() => {
    const resetAndLoad = () => {
      setUnreadCount(0);
      setRecentNotifications([]);
      setNotificationError(null);
      if (getAccessToken()) void loadNotifications();
    };
    resetAndLoad();
    window.addEventListener("auth-changed", resetAndLoad);
    window.addEventListener("storage", resetAndLoad);
    const interval = setInterval(loadNotifications, 30000);
    return () => {
      clearInterval(interval);
      window.removeEventListener("auth-changed", resetAndLoad);
      window.removeEventListener("storage", resetAndLoad);
    };
  }, [loadNotifications]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const getIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "order":
        return <ShoppingBag className="w-4 h-4 text-[#5B4FE9]" />;
      case "delivery":
        return <Package className="w-4 h-4 text-[#12A150]" />;
      case "promo":
        return <Sparkles className="w-4 h-4 text-[#7C3AED]" />;
      default:
        return <Bell className="w-4 h-4 text-[#EA7626]" />;
    }
  };

  const revenueDisplay =
    headerStats !== null
      ? `$${Number(headerStats.total_revenue || 0).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : "$0.00";

  return (
    <>
    <header
      aria-label={title}
      className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 xl:px-7 bg-white border-b border-[#ECEDF2] gap-4 shrink-0 print:hidden"
    >
      {/* ========== Left: Mobile Trigger & Context / Storefront Link ========== */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="p-2 rounded-[10px] hover:bg-[#F6F7FA] text-[#374151] lg:hidden cursor-pointer"
        >
          <Menu size={19} aria-hidden="true" />
        </button>

        {isCollapsed && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="hidden lg:flex p-2 rounded-[10px] hover:bg-[#F6F7FA] text-[#525866] cursor-pointer"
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
          <Globe size={15} className="text-[#5B4FE9]" aria-hidden="true" />
          <span className="hidden sm:inline">View Storefront</span>
          <span className="sm:hidden">Store</span>
          <ExternalLink size={13} className="text-[#8C93A3]" aria-hidden="true" />
        </a>
      </div>

      {/* ========== Center: Command Palette Search Trigger ========== */}
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="Open quick command palette (Command + K)"
        className="hidden md:flex items-center justify-between max-w-[380px] w-full mx-auto px-3.5 py-2 rounded-[12px] bg-[#F6F7FA] border border-[#EEEFF4] hover:bg-white hover:border-[#635BFF]/50 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2.5 text-[12.5px] text-[#6B7280] truncate">
          <Search size={15} className="text-[#8C93A3] shrink-0" aria-hidden="true" />
          <span>Search orders, products, pages & exports...</span>
        </span>
        <kbd className="ml-2 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#6B7280] bg-white border border-[#E2E5EE] rounded-md shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* ========== Right: Live Tickers, Notifications & User Capsule ========== */}
      <div className="flex items-center gap-3.5 shrink-0">
        {/* Live Ticker Metrics (Matches Zentra Top-Right Dual Metric Strip) */}
        <div className="hidden xl:flex items-center gap-5 mr-1">
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              <span className="text-[13px] font-bold text-[#14171F] tabular-nums">
                {revenueDisplay}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#E6F7EF] text-[#12A150] text-[10.5px] font-semibold">
                Live
              </span>
            </div>
            <p className="text-[10.5px] text-[#9CA3AF] mt-0.5">
              Gross Sales, USD
            </p>
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              <span className="text-[13px] font-bold text-[#14171F] tabular-nums">
                {headerStats?.total_orders ?? 0}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#E6F7EF] text-[#12A150] text-[10.5px] font-semibold tabular-nums">
                {headerStats?.pending_orders_count ?? 0} open
              </span>
            </div>
            <p className="text-[10.5px] text-[#9CA3AF] mt-0.5">
              Orders Pipeline
            </p>
          </div>
        </div>

        {/* Mobile Command Palette Trigger */}
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label="Search commands, orders, and products"
          className="md:hidden p-2 rounded-[11px] bg-[#F6F7FA] hover:bg-[#ECEEF4] border border-[#EEEFF4] transition-colors cursor-pointer"
        >
          <Search size={17} className="text-[#374151]" aria-hidden="true" />
        </button>

        {/* Notifications Popover Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            aria-label="Notifications"
            aria-expanded={dropdownOpen}
            className="relative p-2 rounded-[11px] bg-[#F6F7FA] hover:bg-[#ECEEF4] border border-[#EEEFF4] transition-colors cursor-pointer"
          >
            <Bell size={17} className="text-[#374151]" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[17px] h-[17px] px-1 text-[10px] font-bold text-white bg-[#5B4FE9] rounded-full border-2 border-white tabular-nums">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-[18px] shadow-[0_18px_50px_rgba(15,23,42,0.12)] border border-[#ECEDF2] py-2 z-50 origin-top-right">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#F0F1F5]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#14171F] text-sm">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="bg-[#F1F0FF] text-[#5B4FE9] text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <Link
                  href="/admin/notifications"
                  onClick={() => setDropdownOpen(false)}
                  className="text-xs text-[#5B4FE9] hover:text-[#4E43DC] font-semibold flex items-center gap-1"
                >
                  View all <ExternalLink size={12} aria-hidden="true" />
                </Link>
              </div>

              <div className="zentra-scroll max-h-80 divide-y divide-[#F3F4F7]">
                {notificationError && (
                  <div role="alert" className="p-3 text-xs text-rose-700 bg-rose-50">
                    {notificationError}
                    <button
                      type="button"
                      onClick={() => void loadNotifications()}
                      className="ml-2 font-semibold underline cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}
                {recentNotifications.length === 0 ? (
                  <div className="p-6 text-center text-[#8C93A3] text-sm">
                    {notificationError
                      ? "Notifications unavailable"
                      : "No recent notifications"}
                  </div>
                ) : (
                  recentNotifications.map((notif) => (
                    <button
                      type="button"
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`w-full text-left p-3.5 hover:bg-[#F8F9FB] transition-colors flex gap-3 cursor-pointer ${
                        !notif.read ? "bg-[#F6F5FF]/70" : ""
                      }`}
                    >
                      <div className="p-2 rounded-[10px] bg-[#F6F7FA] border border-[#EEEFF4] h-fit shrink-0">
                        {getIcon(notif.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <p
                            className={`text-xs truncate ${
                              !notif.read
                                ? "text-[#14171F] font-bold"
                                : "text-[#374151] font-medium"
                            }`}
                          >
                            {notif.title}
                          </p>
                          {!notif.read && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#5B4FE9] shrink-0" />
                          )}
                          {notif.user_id === null && (
                            <span className="text-[10px] font-medium text-[#8C93A3]">
                              Shared
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6B7280] line-clamp-2 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-[#F0F1F5] bg-[#F8F9FB] rounded-b-[18px]">
                <Link
                  href="/admin/notifications"
                  onClick={() => setDropdownOpen(false)}
                  className="block w-full py-2 text-center text-xs font-semibold text-[#5B4FE9] hover:text-[#4E43DC] hover:bg-[#F1F0FF] rounded-[10px] transition-colors"
                >
                  Manage All Notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Capsule (Matches Zentra Dark Top-Right Avatar Capsule) */}
        <Link
          href="/admin/profile"
          aria-label={`Account profile (${userName})`}
          className="flex items-center gap-2 p-1 pr-2.5 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white transition-colors shadow-xs"
        >
          <span className="w-7 h-7 rounded-full bg-linear-to-br from-[#635BFF] to-[#8B83FF] flex items-center justify-center text-white text-xs font-bold shrink-0">
            {userName.charAt(0).toUpperCase()}
          </span>
          <Menu size={14} className="text-white/85" aria-hidden="true" />
        </Link>
      </div>
    </header>
    <AdminCommandPalette
      open={commandOpen}
      onClose={() => setCommandOpen(false)}
    />
    </>
  );
}
