"use client";

import { useState, useEffect } from "react";
import {
  LayoutGrid,
  ScanLine,
  ShoppingCart,
  Package,
  FolderOpen,
  Tag,
  Users,
  Star,
  Boxes,
  Truck,
  CreditCard,
  ArrowLeftRight,
  RotateCcw,
  FileText,
  BarChart3,
  Bell,
  UserCog,
  Shield,
  Settings,
  Store,
} from "lucide-react";
import Sidebar, { SidebarGroup } from "./Sidebar";
import { statsApi } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

interface AdminSidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}

export default function AdminSidebar({
  isCollapsed = false,
  onToggleCollapse,
  onNavigate,
}: AdminSidebarProps) {
  const [orderCount, setOrderCount] = useState<number | undefined>(undefined);
  const [currentUser, setCurrentUser] = useState<{ name?: string } | null>(null);

  useEffect(() => {
    setCurrentUser(getCurrentUser());
    let isMounted = true;
    const fetchLiveStats = async () => {
      try {
        const res = await statsApi.getOverview();
        if (isMounted && res?.data) {
          const count = res.data.total_orders;
          setOrderCount(count > 0 ? count : undefined);
        }
      } catch (err) {
        console.error("Failed to load sidebar stats:", err);
      }
    };

    fetchLiveStats();
    const interval = setInterval(fetchLiveStats, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const adminGroups: SidebarGroup[] = [
    {
      label: "Main Menu",
      items: [
        {
          title: "Overview",
          href: "/admin/dashboard",
          icon: <LayoutGrid size={17} strokeWidth={1.8} />,
        },
        {
          title: "Point of Sale",
          href: "/admin/pos",
          icon: <ScanLine size={17} strokeWidth={1.8} />,
        },
        {
          title: "Orders",
          href: "/admin/orders",
          icon: <ShoppingCart size={17} strokeWidth={1.8} />,
          badge: orderCount,
        },
        {
          title: "Products",
          href: "/admin/products",
          icon: <Package size={17} strokeWidth={1.8} />,
        },
        {
          title: "Categories",
          href: "/admin/categories",
          icon: <FolderOpen size={17} strokeWidth={1.8} />,
        },
        {
          title: "Analytics",
          href: "/admin/analytics",
          icon: <BarChart3 size={17} strokeWidth={1.8} />,
        },
      ],
    },
    {
      label: "Finance Ops",
      items: [
        {
          title: "Payments",
          href: "/admin/payments",
          icon: <CreditCard size={17} strokeWidth={1.8} />,
        },
        {
          title: "Transactions",
          href: "/admin/transactions",
          icon: <ArrowLeftRight size={17} strokeWidth={1.8} />,
        },
        {
          title: "Refunds",
          href: "/admin/refunds",
          icon: <RotateCcw size={17} strokeWidth={1.8} />,
        },
        {
          title: "Coupons",
          href: "/admin/coupons",
          icon: <Tag size={17} strokeWidth={1.8} />,
        },
        {
          title: "Reports",
          href: "/admin/reports",
          icon: <FileText size={17} strokeWidth={1.8} />,
        },
      ],
    },
    {
      label: "Catalog & Partners",
      items: [
        {
          title: "Inventory",
          href: "/admin/inventory",
          icon: <Boxes size={17} strokeWidth={1.8} />,
        },
        {
          title: "Sellers",
          href: "/admin/sellers",
          icon: <Store size={17} strokeWidth={1.8} />,
        },
        {
          title: "Suppliers",
          href: "/admin/suppliers",
          icon: <Truck size={17} strokeWidth={1.8} />,
        },
        {
          title: "Customers",
          href: "/admin/customers",
          icon: <Users size={17} strokeWidth={1.8} />,
        },
        {
          title: "Reviews",
          href: "/admin/reviews",
          icon: <Star size={17} strokeWidth={1.8} />,
        },
      ],
    },
    {
      label: "System",
      items: [
        {
          title: "Notifications",
          href: "/admin/notifications",
          icon: <Bell size={17} strokeWidth={1.8} />,
        },
        {
          title: "Admin Users",
          href: "/admin/employees",
          icon: <UserCog size={17} strokeWidth={1.8} />,
        },
        {
          title: "Roles & Access",
          href: "/admin/roles",
          icon: <Shield size={17} strokeWidth={1.8} />,
        },
        {
          title: "Settings",
          href: "/admin/settings",
          icon: <Settings size={17} strokeWidth={1.8} />,
        },
      ],
    },
  ];

  return (
    <Sidebar
      groups={adminGroups}
      title="Blue Panda"
      isCollapsed={isCollapsed}
      onToggleCollapse={onToggleCollapse}
      onNavigate={onNavigate}
      userName={currentUser?.name || "Admin"}
      userRole="Admin"
      profileHref="/admin/profile"
    />
  );
}
