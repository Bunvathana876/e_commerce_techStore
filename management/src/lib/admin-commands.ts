export interface AdminCommandItem {
  id: string;
  label: string;
  description: string;
  section: "Quick Actions" | "Navigation" | "Exports";
  href?: string;
  exportAction?: "orders" | "products" | "customers" | "executive";
  keywords: string[];
}

export const ADMIN_COMMANDS: AdminCommandItem[] = [
  {
    id: "action-create-product",
    label: "Add New Product",
    description: "Create a new item in the product catalog",
    section: "Quick Actions",
    href: "/admin/products/create",
    keywords: ["new", "create", "product", "sku", "item", "catalog"],
  },
  {
    id: "action-pos",
    label: "Open POS Terminal",
    description: "Launch point-of-sale checkout and receipt printing",
    section: "Quick Actions",
    href: "/admin/pos",
    keywords: ["pos", "cashier", "register", "checkout", "receipt", "sale"],
  },
  {
    id: "action-reports",
    label: "Open Data Export Center",
    description: "View financial reports and download CSV or JSON exports",
    section: "Quick Actions",
    href: "/admin/reports",
    keywords: ["reports", "export", "csv", "json", "reconciliation", "finance"],
  },
  {
    id: "export-orders-csv",
    label: "Export Orders (CSV)",
    description: "Download all customer orders as a spreadsheet",
    section: "Exports",
    exportAction: "orders",
    keywords: ["export", "download", "orders", "csv", "excel", "spreadsheet"],
  },
  {
    id: "export-products-csv",
    label: "Export Products Catalog (CSV)",
    description: "Download product pricing, stock levels, and ratings",
    section: "Exports",
    exportAction: "products",
    keywords: ["export", "download", "products", "catalog", "inventory", "csv"],
  },
  {
    id: "export-customers-csv",
    label: "Export Customers (CSV)",
    description: "Download customer directory with order counts and total spend",
    section: "Exports",
    exportAction: "customers",
    keywords: ["export", "download", "customers", "users", "csv"],
  },
  {
    id: "export-executive-csv",
    label: "Export 30-Day Revenue Trend (CSV)",
    description: "Download daily gross revenue, refunds, and net revenue",
    section: "Exports",
    exportAction: "executive",
    keywords: ["export", "download", "revenue", "executive", "finance", "csv"],
  },
  {
    id: "nav-dashboard",
    label: "Dashboard Overview",
    description: "Executive KPIs, revenue chart, and recent activity",
    section: "Navigation",
    href: "/admin/dashboard",
    keywords: ["dashboard", "home", "overview", "kpi", "metrics"],
  },
  {
    id: "nav-orders",
    label: "Orders Management",
    description: "Track, filter, bulk-update, and fulfill orders",
    section: "Navigation",
    href: "/admin/orders",
    keywords: ["orders", "fulfillment", "shipping", "status"],
  },
  {
    id: "nav-products",
    label: "Products",
    description: "Manage products, discounts, stock, and status",
    section: "Navigation",
    href: "/admin/products",
    keywords: ["products", "catalog", "items", "sku"],
  },
  {
    id: "nav-categories",
    label: "Categories",
    description: "Organize storefront product categories",
    section: "Navigation",
    href: "/admin/categories",
    keywords: ["categories", "taxonomy", "departments"],
  },
  {
    id: "nav-inventory",
    label: "Inventory & Warehouses",
    description: "Multi-warehouse stock levels, purchase orders, and ledger",
    section: "Navigation",
    href: "/admin/inventory",
    keywords: ["inventory", "stock", "warehouse", "ledger", "purchase"],
  },
  {
    id: "nav-customers",
    label: "Users & Customers",
    description: "Inspect registered customers and account status",
    section: "Navigation",
    href: "/admin/customers",
    keywords: ["customers", "users", "buyers", "accounts"],
  },
  {
    id: "nav-sellers",
    label: "Sellers & Marketplace Stores",
    description: "Approve, review, and manage seller stores",
    section: "Navigation",
    href: "/admin/sellers",
    keywords: ["sellers", "merchants", "vendors", "stores"],
  },
  {
    id: "nav-coupons",
    label: "Coupons & Promotions",
    description: "Manage discount codes and minimum order rules",
    section: "Navigation",
    href: "/admin/coupons",
    keywords: ["coupons", "promo", "discounts", "codes"],
  },
  {
    id: "nav-reviews",
    label: "Review Moderation",
    description: "Approve, reply to, or moderate product reviews",
    section: "Navigation",
    href: "/admin/reviews",
    keywords: ["reviews", "ratings", "moderation", "feedback"],
  },
  {
    id: "nav-refunds",
    label: "Refunds",
    description: "Process customer refunds and restock items",
    section: "Navigation",
    href: "/admin/refunds",
    keywords: ["refunds", "returns", "disputes"],
  },
  {
    id: "nav-payments",
    label: "Payments",
    description: "Review payment settlements and methods",
    section: "Navigation",
    href: "/admin/payments",
    keywords: ["payments", "stripe", "cod", "billing"],
  },
  {
    id: "nav-transactions",
    label: "Transactions",
    description: "Inspect payment and refund ledger activity",
    section: "Navigation",
    href: "/admin/transactions",
    keywords: ["transactions", "ledger", "accounting"],
  },
  {
    id: "nav-suppliers",
    label: "Suppliers",
    description: "Manage wholesale suppliers and lead times",
    section: "Navigation",
    href: "/admin/suppliers",
    keywords: ["suppliers", "wholesale", "procurement"],
  },
  {
    id: "nav-analytics",
    label: "Analytics",
    description: "Sales trends and store performance breakdown",
    section: "Navigation",
    href: "/admin/analytics",
    keywords: ["analytics", "charts", "performance", "trends"],
  },
  {
    id: "nav-settings",
    label: "Store Settings",
    description: "Configure shipping rules, payment toggles, and store metadata",
    section: "Navigation",
    href: "/admin/settings",
    keywords: ["settings", "config", "shipping", "store"],
  },
];

export function parseOrderIdFromQuery(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = /^(?:#?ord-?|#)?(\d{1,9})$/i.exec(trimmed);
  if (!match) return null;
  const num = Number(match[1]);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export function filterAdminCommands(
  query: string,
  commands: AdminCommandItem[] = ADMIN_COMMANDS
): AdminCommandItem[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return commands.slice(0, 10);

  const tokens = normalized.split(/\s+/).filter(Boolean);
  return commands.filter((cmd) => {
    const haystack = `${cmd.label} ${cmd.description} ${cmd.section} ${cmd.keywords.join(" ")}`.toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
