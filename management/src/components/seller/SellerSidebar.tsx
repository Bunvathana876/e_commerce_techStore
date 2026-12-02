"use client";

import { STOREFRONT_URL } from "@/lib/config";
import { useState, useEffect, ReactNode } from "react";
import {
  LayoutGrid,
  Package,
  PlusCircle,
  Boxes,
  ShoppingCart,
  BarChart3,
  Store,
  Settings,
  ExternalLink,
} from "lucide-react";
import Sidebar, { SidebarGroup, SidebarQuickStep } from "@/components/layout/Sidebar";
import { getCurrentUser } from "@/lib/auth";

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
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}

const SELLER_STEPS: SidebarQuickStep[] = [
  {
    title: "Store Overview",
    description: "Monitor seller revenue, pending shipments, and rating health",
    href: "/seller",
  },
  {
    title: "Catalog Listings",
    description: "Inspect your active products, stock counts, and pricing",
    href: "/seller/products",
  },
  {
    title: "Order Fulfillment",
    description: "Advance order shipping statuses and attach carrier tracking",
    href: "/seller/orders",
  },
  {
    title: "Merchant Profile",
    description: "Keep your store description, logo, and contact info updated",
    href: "/seller/store",
  },
];

export default function SellerSidebar({
  isCollapsed = false,
  onToggleCollapse,
  onNavigate,
}: SellerSidebarProps) {
  const [currentUser, setCurrentUser] = useState<{ name?: string } | null>(null);

  useEffect(() => {
    setCurrentUser(getCurrentUser());
  }, []);

  const navGroups: SidebarGroup[] = [
    {
      label: "Main Menu",
      items: [
        {
          title: "Overview",
          href: "/seller",
          icon: <LayoutGrid size={17} strokeWidth={1.8} />,
        },
        {
          title: "My Products",
          href: "/seller/products",
          icon: <Package size={17} strokeWidth={1.8} />,
        },
        {
          title: "Orders",
          href: "/seller/orders",
          icon: <ShoppingCart size={17} strokeWidth={1.8} />,
        },
        {
          title: "Store Profile",
          href: "/seller/store",
          icon: <Store size={17} strokeWidth={1.8} />,
        },
      ],
    },
    {
      label: "Merchant Ops",
      items: [
        {
          title: "Add Product",
          href: "/seller/products/new",
          icon: <PlusCircle size={17} strokeWidth={1.8} />,
          disabled: true,
          badge: "Phase C",
        },
        {
          title: "Inventory",
          href: "/seller/inventory",
          icon: <Boxes size={17} strokeWidth={1.8} />,
          disabled: true,
          badge: "Phase C",
        },
        {
          title: "Sales Analytics",
          href: "/seller/analytics",
          icon: <BarChart3 size={17} strokeWidth={1.8} />,
          disabled: true,
          badge: "Phase C",
        },
        {
          title: "Settings",
          href: "/seller/settings",
          icon: <Settings size={17} strokeWidth={1.8} />,
          disabled: true,
          badge: "Phase C",
        },
        {
          title: "Public Storefront",
          href: STOREFRONT_URL,
          icon: <ExternalLink size={17} strokeWidth={1.8} />,
          external: true,
        },
      ],
    },
  ];

  return (
    <Sidebar
      groups={navGroups}
      title="Seller Center"
      isCollapsed={isCollapsed}
      onToggleCollapse={onToggleCollapse}
      onNavigate={onNavigate}
      userName={currentUser?.name || "Verified Seller"}
      userRole="Merchant"
      profileHref="/seller/store"
      quickSteps={SELLER_STEPS}
    />
  );
}
