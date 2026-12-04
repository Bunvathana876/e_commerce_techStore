"use client";

import { API_DOCS_URL } from "@/lib/config";

import Link from "next/link";
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ShoppingCart,
  Package,
  ArrowUpRight,
  RefreshCw,
  Database,
  Plus,
  ShoppingBag,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Layers,
  Clock,
  MoreVertical,
} from "lucide-react";
import {
  statsApi,
  productsApi,
  ordersApi,
  DashboardStats,
  ApiProduct,
  ApiOrder,
} from "@/lib/api";

const ALLOCATION_COLORS = [
  "#F5841F",
  "#635BFF",
  "#F3BA2F",
  "#3B82F6",
  "#94A3B8",
];

function SparklineSvg({
  values,
  id,
  color = "#16B364",
}: {
  values: number[];
  id: string;
  color?: string;
}) {
  const pts = values.length >= 2 ? values : [0, 0, 0, 0, 0, 0];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = max - min || 1;
  const width = 160;
  const height = 38;
  const padY = 5;

  const coords = pts.map((v, idx) => {
    const x = (idx / (pts.length - 1)) * width;
    const normalized = max === min ? 0.55 : (v - min) / range;
    const y = height - padY - normalized * (height - padY * 2);
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      const prev = coords[i - 1];
      const cx = ((prev.x + pt.x) / 2).toFixed(1);
      return `C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    })
    .join(" ");

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-9 mt-2.5 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function formatUsd(value: number | string | undefined | null): string {
  const num = typeof value === "number" ? value : parseFloat(String(value ?? 0));
  const safe = Number.isFinite(num) ? num : 0;
  return `$${safe.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function RadialTickGauge({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: { color: string; share: number }[];
  centerLabel: string;
  centerValue: string;
}) {
  const totalTicks = 40;
  const cx = 140;
  const cy = 114;
  const rInner = 76;
  const rOuter = 98;

  const tickColors: string[] = [];
  if (segments.length === 0) {
    for (let i = 0; i < totalTicks; i++) tickColors.push("#E2E8F0");
  } else {
    let assigned = 0;
    segments.forEach((seg, idx) => {
      const count =
        idx === segments.length - 1
          ? Math.max(0, totalTicks - assigned)
          : Math.round((seg.share / 100) * totalTicks);
      for (let k = 0; k < count && tickColors.length < totalTicks; k++) {
        tickColors.push(seg.color);
      }
      assigned += count;
    });
    while (tickColors.length < totalTicks) {
      tickColors.push(segments[segments.length - 1]?.color || "#94A3B8");
    }
  }

  return (
    <div className="relative pt-1">
      <svg
        viewBox="0 0 280 124"
        className="w-full max-w-[252px] mx-auto block"
        role="img"
        aria-label={`${centerLabel}: ${centerValue}`}
      >
        <defs>
          <radialGradient id="gaugeGlow" cx="50%" cy="95%" r="55%">
            <stop offset="0%" stopColor="#635BFF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#635BFF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d={`M ${cx - rInner + 6} ${cy} A ${rInner - 6} ${rInner - 6} 0 0 1 ${cx + rInner - 6} ${cy} Z`}
          fill="url(#gaugeGlow)"
        />
        {tickColors.map((color, i) => {
          const angleDeg = 180 - (i / (totalTicks - 1)) * 180;
          const rad = (angleDeg * Math.PI) / 180;
          const x1 = cx + rInner * Math.cos(rad);
          const y1 = cy - rInner * Math.sin(rad);
          const x2 = cx + rOuter * Math.cos(rad);
          const y2 = cy - rOuter * Math.sin(rad);
          return (
            <line
              key={i}
              x1={x1.toFixed(2)}
              y1={y1.toFixed(2)}
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              stroke={color}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      <div className="absolute inset-x-0 bottom-2 text-center pointer-events-none">
        <p className="text-[11px] font-medium text-[#8C93A3]">{centerLabel}</p>
        <p className="text-[20px] font-bold text-[#14171F] tracking-tight tabular-nums mt-0.5">
          {centerValue}
        </p>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [catalogProducts, setCatalogProducts] = useState<ApiProduct[]>([]);
  const [allOrders, setAllOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [chartWindow, setChartWindow] = useState<"6M" | "1Y" | "ALL">("1Y");
  const [tableTab, setTableTab] = useState<"orders" | "products">("orders");
  const [summaryTab, setSummaryTab] = useState<"summary" | "schedule">("summary");

  // Calendar State
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [referenceNow, setReferenceNow] = useState<number>(() => Date.now());

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setStatsLoading(true);
    setCatalogLoading(true);
    setOrdersLoading(true);
    setLoadError(null);
    const statsRequest = statsApi.getOverview()
      .then((response) => {
        if (!response.success || !response.data) throw new Error("Dashboard statistics did not load.");
        setStats(response.data);
        return true;
      })
      .catch(() => false)
      .finally(() => setStatsLoading(false));
    const catalogRequest = productsApi.list({ limit: 50, sort: "popular" })
      .then((response) => {
        if (!response.success || !response.data?.items) throw new Error("Dashboard catalog did not load.");
        setCatalogProducts(response.data.items);
        return true;
      })
      .catch(() => false)
      .finally(() => setCatalogLoading(false));
    const ordersRequest = ordersApi.listAll()
      .then((response) => {
        if (!response.success || !response.data) throw new Error("Dashboard orders did not load.");
        setAllOrders(response.data);
        return true;
      })
      .catch(() => false)
      .finally(() => setOrdersLoading(false));

    const results = await Promise.all([statsRequest, catalogRequest, ordersRequest]);
    if (results.every(Boolean)) {
      setReferenceNow(Date.now());
    } else {
      setLoadError("Some dashboard data could not be loaded.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  const topProducts = useMemo(() => catalogProducts.slice(0, 6), [catalogProducts]);
  const recentOrders = useMemo(() => allOrders.slice(0, 5), [allOrders]);

  // Real category allocation from catalog items
  const categoryAllocation = useMemo(() => {
    if (catalogProducts.length === 0) return [];
    const counts = new Map<string, number>();
    for (const p of catalogProducts) {
      const cat = p.category?.name || "General";
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const topFour = sorted.slice(0, 4);
    const othersCount = sorted.slice(4).reduce((sum, [, c]) => sum + c, 0);
    const entries =
      othersCount > 0 ? [...topFour, ["Others", othersCount] as [string, number]] : topFour;
    const total = catalogProducts.length || 1;

    return entries.map(([name, count], idx) => ({
      name,
      count,
      share: Number(((count / total) * 100).toFixed(1)),
      color: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length],
    }));
  }, [catalogProducts]);

  // Build 42-stem impulse + curve series from real order timestamps
  const chartData = useMemo(() => {
    const bucketCount = 42;
    const now = referenceNow;
    const spanDays = chartWindow === "6M" ? 180 : chartWindow === "1Y" ? 365 : 540;
    const startMs = now - spanDays * 86400000;
    const stepMs = (now - startMs) / bucketCount;

    const buckets = new Array<number>(bucketCount).fill(0);
    const counts = new Array<number>(bucketCount).fill(0);

    for (const o of allOrders) {
      if (o.status === "cancelled") continue;
      const ts = o.created_at ? new Date(o.created_at).getTime() : now;
      if (Number.isNaN(ts) || ts < startMs) continue;
      const idx = Math.min(
        bucketCount - 1,
        Math.max(0, Math.floor((ts - startMs) / stepMs))
      );
      const val = typeof o.total === "number" ? o.total : parseFloat(o.total || "0");
      buckets[idx] += Number.isFinite(val) ? val : 0;
      counts[idx] += 1;
    }

    const monthShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const axisLabels: string[] = [];
    for (let m = 0; m < 7; m++) {
      const d = new Date(startMs + (m / 6) * (now - startMs));
      axisLabels.push(monthShort[d.getMonth()]);
    }

    const peakVal = Math.max(...buckets, 0);
    const activeOrdersCount = counts.reduce((a, b) => a + b, 0);
    const periodTotal = buckets.reduce((a, b) => a + b, 0);

    return {
      buckets,
      counts,
      peakVal,
      activeOrdersCount,
      periodTotal,
      axisLabels,
    };
  }, [allOrders, chartWindow, referenceNow]);

  // Sparkline series derived from real data (cumulative for order counts so steady order flow shows growth)
  const sparkSeries = useMemo(() => {
    const revSlice = chartData.buckets.slice(-12);
    let runningOrders = 0;
    const ordCumulative = chartData.counts.slice(-12).map((c) => {
      runningOrders += c;
      return runningOrders;
    });
    const stockSlice = catalogProducts.slice(0, 12).map((p) => p.stock);
    const priceSlice = catalogProducts
      .slice(0, 12)
      .map((p) => (typeof p.price === "number" ? p.price : parseFloat(p.price || "0")));

    const ensure = (arr: number[], fallback: number) =>
      arr.some((n) => n > 0) && Math.max(...arr) !== Math.min(...arr)
        ? arr
        : [0, fallback * 0.35, fallback * 0.55, fallback * 0.48, fallback * 0.78, fallback];

    return {
      revenue: ensure(revSlice, stats?.total_revenue ?? 0),
      orders: ensure(ordCumulative, stats?.total_orders ?? 0),
      products: ensure(stockSlice, stats?.total_products ?? 0),
      users: ensure(priceSlice, stats?.total_users ?? 0),
    };
  }, [chartData, catalogProducts, stats]);

  const fulfillmentRate = useMemo(() => {
    if (allOrders.length === 0) return "0.0%";
    const nonCancelled = allOrders.filter((o) => o.status !== "cancelled").length;
    return `${((nonCancelled / allOrders.length) * 100).toFixed(1)}%`;
  }, [allOrders]);

  // Calendar Calculations
  const currentYear = calendarDate.getFullYear();
  const currentMonth = calendarDate.getMonth();
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const dayNames = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();
    const days: { day: number; isCurrentMonth: boolean; date: Date }[] = [];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      days.push({
        day: dayNum,
        isCurrentMonth: false,
        date: new Date(currentYear, currentMonth - 1, dayNum),
      });
    }
    for (let i = 1; i <= daysInCurrentMonth; i++) {
      days.push({
        day: i,
        isCurrentMonth: true,
        date: new Date(currentYear, currentMonth, i),
      });
    }
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        day: i,
        isCurrentMonth: false,
        date: new Date(currentYear, currentMonth + 1, i),
      });
    }
    return days;
  }, [currentYear, currentMonth]);

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (date: Date) =>
    date.getDate() === selectedDate.getDate() &&
    date.getMonth() === selectedDate.getMonth() &&
    date.getFullYear() === selectedDate.getFullYear();

  const totalRevenueFormatted = statsLoading
    ? "..."
    : `$${Number(stats?.total_revenue ?? 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;

  // SVG Geometry for Main Revenue Impulse + Curve Chart
  const svgW = 740;
  const svgH = 198;
  const baseLineY = 166;
  const topY = 32;
  const hlStart = 12;
  const hlEnd = 28;

  const chartPoints = useMemo(() => {
    const maxB = chartData.peakVal || 1;
    return chartData.buckets.map((val, idx) => {
      const x = 18 + (idx / (chartData.buckets.length - 1)) * (svgW - 36);
      const ratio = chartData.peakVal > 0 ? val / maxB : 0.12;
      const stemTop = baseLineY - Math.max(14, ratio * (baseLineY - topY));
      const lineY = baseLineY - Math.max(8, ratio * (baseLineY - topY - 22) * 0.72);
      return { x, stemTop, lineY, val };
    });
  }, [chartData]);

  const buildSmoothPath = (pts: { x: number; lineY: number }[]) =>
    pts
      .map((p, i) => {
        if (i === 0) return `M ${p.x.toFixed(1)} ${p.lineY.toFixed(1)}`;
        const prev = pts[i - 1];
        const cx = ((prev.x + p.x) / 2).toFixed(1);
        return `C ${cx} ${prev.lineY.toFixed(1)}, ${cx} ${p.lineY.toFixed(1)}, ${p.x.toFixed(1)} ${p.lineY.toFixed(1)}`;
      })
      .join(" ");

  const fullCurvePath = buildSmoothPath(chartPoints);
  const highlightPts = chartPoints.slice(hlStart, hlEnd + 1);
  const highlightCurvePath = buildSmoothPath(highlightPts);

  const getOrderTone = (status: string) => {
    const s = (status || "pending").toLowerCase();
    if (s === "delivered" || s === "completed") return "text-[#12A150]";
    if (s === "cancelled") return "text-[#E11D48]";
    if (s === "pending") return "text-[#D97706]";
    return "text-[#5B4FE9]";
  };

  const getOrderAvatarStyle = (idx: number) => {
    const styles = [
      "bg-[#F5841F] text-white",
      "bg-[#635BFF] text-white",
      "bg-[#14171F] text-white",
      "bg-[#3B82F6] text-white",
      "bg-[#16B364] text-white",
    ];
    return styles[idx % styles.length];
  };

  if (loadError && !stats) {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        <h1 className="text-lg font-semibold">Could not load store overview</h1>
        <p className="mt-2">{loadError}</p>
        <button type="button" onClick={() => void fetchDashboardData()} className="mt-4 min-h-11 rounded-lg border border-red-300 bg-white px-4 font-semibold hover:bg-red-100">Retry loading</button>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8 max-w-[1600px] mx-auto">
      {/* ========== Top Editorial Header (Matches "Portfolio Overview" Row) ========== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#14171F]">
            Store Overview
          </h1>
          <p className="text-[13px] text-[#8C93A3] mt-0.5">
            Your overall store performance, catalog, and order distribution
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/products/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-linear-to-r from-[#5B4FE9] via-[#635BFF] to-[#6E63FF] hover:from-[#4E43DC] hover:to-[#5B4FE9] text-white text-[12.5px] font-semibold shadow-[0_6px_16px_-2px_rgba(91,79,233,0.34)] transition-all"
          >
            <span>Add Product</span>
            <Plus size={15} aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => void fetchDashboardData()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-white hover:bg-[#F8F9FB] text-[#374151] border border-[#E5E7EB] text-[12.5px] font-medium shadow-2xs cursor-pointer disabled:opacity-60"
          >
            <span>Refresh</span>
            <RefreshCw
              size={14}
              className={loading ? "animate-spin text-[#5B4FE9]" : "text-[#6B7280]"}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span>Some dashboard data could not be loaded.</span>
          <button type="button" onClick={() => void fetchDashboardData()} className="min-h-11 rounded-lg border border-amber-300 bg-white px-4 font-semibold hover:bg-amber-100">Retry loading</button>
        </div>
      )}

      {/* ========== 12-Column Zentra Grid ========== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* ==================== LEFT COLUMN (8 Cols) ==================== */}
        <div className="xl:col-span-8 space-y-6">
          {/* 1. 4-Card Sparkline KPI Strip inside Soft Well */}
          <div className="bg-[#F6F7FA] rounded-[20px] p-2.5 border border-[#EFF0F5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Revenue */}
            <div className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] shadow-[0_1px_2px_rgba(16,24,40,0.02)]">
              <p className="text-[11.5px] font-medium text-[#8C93A3]">Paid order revenue</p>
              <div className="flex items-baseline gap-1.5 mt-1 flex-wrap">
                <span className="text-[18px] font-bold text-[#14171F] tracking-tight tabular-nums">
                  {totalRevenueFormatted}
                </span>
                <span className="text-[11px] font-semibold text-[#12A150]">
                  As of refresh
                </span>
              </div>
              <SparklineSvg values={sparkSeries.revenue} id="spark-rev" />
            </div>

            {/* Total Orders */}
            <Link
              href="/admin/orders"
              className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] hover:border-[#635BFF]/35 shadow-[0_1px_2px_rgba(16,24,40,0.02)] transition-colors block"
            >
              <p className="text-[11.5px] font-medium text-[#8C93A3]">Total Orders</p>
              <div className="flex items-baseline gap-1.5 mt-1 flex-wrap">
                <span className="text-[18px] font-bold text-[#14171F] tracking-tight tabular-nums">
                  {statsLoading ? "..." : stats?.total_orders ?? 0}
                </span>
                <span className="text-[11px] font-semibold text-[#12A150] tabular-nums">
                  {stats?.pending_orders_count ?? 0} pending
                </span>
              </div>
              <SparklineSvg values={sparkSeries.orders} id="spark-ord" />
            </Link>

            {/* Catalog Products */}
            <Link
              href="/admin/products"
              className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] hover:border-[#635BFF]/35 shadow-[0_1px_2px_rgba(16,24,40,0.02)] transition-colors block"
            >
              <p className="text-[11.5px] font-medium text-[#8C93A3]">Catalog Products</p>
              <div className="flex items-baseline gap-1.5 mt-1 flex-wrap">
                <span className="text-[18px] font-bold text-[#14171F] tracking-tight tabular-nums">
                  {statsLoading ? "..." : stats?.total_products ?? 0}
                </span>
                <span className="text-[11px] font-semibold text-[#12A150] tabular-nums">
                  {stats?.low_stock_count ?? 0} low stock
                </span>
              </div>
              <SparklineSvg values={sparkSeries.products} id="spark-prod" />
            </Link>

            {/* Customers & Users */}
            <Link
              href="/admin/customers"
              className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] hover:border-[#635BFF]/35 shadow-[0_1px_2px_rgba(16,24,40,0.02)] transition-colors block"
            >
              <p className="text-[11.5px] font-medium text-[#8C93A3]">Active Accounts</p>
              <div className="flex items-baseline gap-1.5 mt-1 flex-wrap">
                <span className="text-[18px] font-bold text-[#14171F] tracking-tight tabular-nums">
                  {statsLoading ? "..." : stats?.total_users ?? 0}
                </span>
                <span className="text-[11px] font-semibold text-[#12A150] tabular-nums">
                  {stats?.total_categories ?? 0} categories
                </span>
              </div>
              <SparklineSvg values={sparkSeries.users} id="spark-usr" />
            </Link>
          </div>

          {/* 2. Main Impulse-Stem & Trend Overview Chart (Matches "Portfolio Chart") */}
          <div className="px-1 pt-1">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[12px] font-medium text-[#8C93A3]">
                  Revenue Chart
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <h2 className="text-[25px] sm:text-[27px] font-bold text-[#14171F] tracking-[-0.02em] tabular-nums">
                    {totalRevenueFormatted}
                  </h2>
                  <span className="text-[12.5px] font-semibold text-[#12A150] tabular-nums">
                    {fulfillmentRate} fulfilled
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="dashboard-chart-window" className="sr-only">
                  Chart timeframe
                </label>
                <select
                  id="dashboard-chart-window"
                  value={chartWindow}
                  onChange={(e) => setChartWindow(e.target.value as "6M" | "1Y" | "ALL")}
                  className="px-3 py-1.5 rounded-[10px] bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#14171F] shadow-2xs focus:outline-none focus:border-[#635BFF] cursor-pointer"
                >
                  <option value="6M">6M</option>
                  <option value="1Y">1Y</option>
                  <option value="ALL">All</option>
                </select>
              </div>
            </div>

            <div className="relative mt-3">
              {/* Callout Pills (Matches Zentra Actual / Period Badges) */}
              <div className="hidden sm:flex items-center justify-between max-w-[460px] mx-auto px-4 -mb-2 relative z-10 pointer-events-none">
                <div className="bg-white rounded-[10px] border border-[#ECEDF2] shadow-[0_8px_20px_rgba(15,23,42,0.06)] px-3 py-1.5 text-[11px] flex items-center gap-1.5">
                  <span className="font-semibold text-[#14171F] tabular-nums">
                    Period: ${chartData.periodTotal.toFixed(0)}
                  </span>
                  <span className="text-[#8C93A3] tabular-nums">
                    Orders: {chartData.activeOrdersCount}
                  </span>
                </div>

                <div className="bg-white rounded-[10px] border border-[#ECEDF2] shadow-[0_8px_20px_rgba(15,23,42,0.06)] px-3 py-1.5 text-[11px] flex items-center gap-1.5">
                  <span className="font-semibold text-[#14171F] tabular-nums">
                    Peak: ${chartData.peakVal.toFixed(0)}
                  </span>
                  <span className="text-[#8C93A3] tabular-nums">
                    Catalog: {stats?.total_products ?? 0}
                  </span>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label="Store revenue and order volume chart"
              >
                <defs>
                  <linearGradient id="zentraOrangeWash" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F5841F" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#F5841F" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="zentraBlueWash" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#93A8C7" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#93A8C7" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Highlight range warm wash */}
                {chartPoints[hlStart] && chartPoints[hlEnd] && (
                  <rect
                    x={chartPoints[hlStart].x}
                    y={topY}
                    width={chartPoints[hlEnd].x - chartPoints[hlStart].x}
                    height={baseLineY - topY}
                    fill="url(#zentraOrangeWash)"
                    rx="6"
                  />
                )}

                {/* Vertical impulse stems */}
                {chartPoints.map((pt, idx) => {
                  const inFocus = idx >= hlStart && idx <= hlEnd;
                  return (
                    <line
                      key={idx}
                      x1={pt.x.toFixed(1)}
                      y1={pt.stemTop.toFixed(1)}
                      x2={pt.x.toFixed(1)}
                      y2={baseLineY}
                      stroke={inFocus ? "#ED8B36" : "#CBD5E1"}
                      strokeWidth={inFocus ? "2" : "1.5"}
                      strokeLinecap="round"
                      opacity={inFocus ? 0.85 : 0.7}
                    />
                  );
                })}

                {/* Outer subtle slate curve */}
                <path
                  d={`${fullCurvePath} L ${chartPoints[chartPoints.length - 1]?.x ?? svgW} ${baseLineY} L ${chartPoints[0]?.x ?? 0} ${baseLineY} Z`}
                  fill="url(#zentraBlueWash)"
                />
                <path
                  d={fullCurvePath}
                  fill="none"
                  stroke="#9DB0CE"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />

                {/* Highlighted active orange curve */}
                {highlightPts.length > 1 && (
                  <path
                    d={highlightCurvePath}
                    fill="none"
                    stroke="#EA7626"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                )}

                {/* Orange marker triangles at focus bounds */}
                {[chartPoints[hlStart], chartPoints[hlEnd]].map(
                  (bound, bIdx) =>
                    bound && (
                      <polygon
                        key={bIdx}
                        points={`${bound.x - 4.5},${topY - 2} ${bound.x + 4.5},${topY - 2} ${bound.x},${topY + 5}`}
                        fill="#EA7626"
                      />
                    )
                )}

                {/* Baseline & fine ruler ticks */}
                <line
                  x1={18}
                  y1={baseLineY}
                  x2={svgW - 18}
                  y2={baseLineY}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                />
                {chartPoints[hlStart] && chartPoints[hlEnd] && (
                  <>
                    <line
                      x1={chartPoints[hlStart].x}
                      y1={baseLineY + 22}
                      x2={chartPoints[hlEnd].x}
                      y2={baseLineY + 22}
                      stroke="#9CA3AF"
                      strokeWidth="1"
                    />
                    {Array.from({ length: 29 }).map((_, tIdx) => {
                      const tx =
                        chartPoints[hlStart].x +
                        (tIdx / 28) * (chartPoints[hlEnd].x - chartPoints[hlStart].x);
                      const major = tIdx % 7 === 0;
                      return (
                        <line
                          key={tIdx}
                          x1={tx}
                          y1={baseLineY + 22}
                          x2={tx}
                          y2={baseLineY + (major ? 28 : 25)}
                          stroke="#9CA3AF"
                          strokeWidth="1"
                        />
                      );
                    })}
                  </>
                )}

                {/* Month labels */}
                {chartData.axisLabels.map((lbl, idx) => {
                  const lx = 24 + (idx / (chartData.axisLabels.length - 1)) * (svgW - 48);
                  const isFocusedMonth = idx >= 2 && idx <= 4;
                  return (
                    <text
                      key={`${lbl}-${idx}`}
                      x={lx}
                      y={baseLineY + 16}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isFocusedMonth
                          ? "fill-[#14171F] font-semibold"
                          : "fill-[#9CA3AF] font-medium"
                      }`}
                    >
                      {lbl}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 3. Bottom Records Panel (Matches "Your Assets" Table Well) */}
          <div className="bg-[#F6F7FA] rounded-[20px] p-5 border border-[#EFF0F5]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setTableTab("orders")}
                  className={`text-[15.5px] transition-colors cursor-pointer ${
                    tableTab === "orders"
                      ? "font-bold text-[#14171F]"
                      : "font-medium text-[#8C93A3] hover:text-[#374151]"
                  }`}
                >
                  Recent Orders
                </button>
                <button
                  type="button"
                  onClick={() => setTableTab("products")}
                  className={`text-[15.5px] transition-colors cursor-pointer ${
                    tableTab === "products"
                      ? "font-bold text-[#14171F]"
                      : "font-medium text-[#8C93A3] hover:text-[#374151]"
                  }`}
                >
                  Catalog Preview
                </button>
              </div>

              <Link
                href={tableTab === "orders" ? "/admin/orders" : "/admin/products"}
                className="px-3.5 py-1.5 rounded-[10px] bg-white hover:bg-[#F8F9FB] border border-[#E5E7EB] text-[12px] font-semibold text-[#14171F] shadow-2xs transition-colors"
              >
                View More
              </Link>
            </div>

            {(tableTab === "orders" ? ordersLoading : catalogLoading) ? (
              <div className="py-14 text-center text-[#8C93A3] text-sm">
                <div className="w-6 h-6 border-2 border-[#5B4FE9] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading live records…
              </div>
            ) : tableTab === "orders" ? (
              recentOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[11.5px] text-[#9CA3AF] border-b border-[#E8EAF0]">
                        <th scope="col" className="font-medium pb-3 pr-4">
                          Order
                        </th>
                        <th scope="col" className="font-medium pb-3 px-4">
                          Customer
                        </th>
                        <th scope="col" className="font-medium pb-3 px-4">
                          Value
                        </th>
                        <th scope="col" className="font-medium pb-3 px-4">
                          Status
                        </th>
                        <th scope="col" className="font-medium pb-3 pl-4 text-right">
                          Payment
                        </th>
                        <th scope="col" className="font-medium pb-3 pl-2 w-8">
                          <span className="sr-only">Action</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBEDF3]">
                      {recentOrders.map((order, idx) => {
                        const totalNum =
                          typeof order.total === "number"
                            ? order.total
                            : parseFloat(order.total || "0");
                        const itemCount = order.items?.length || 1;
                        return (
                          <tr
                            key={order.id}
                            className="hover:bg-white/70 transition-colors"
                          >
                            <td className="py-3.5 pr-4">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="flex items-center gap-3 group"
                              >
                                <span
                                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${getOrderAvatarStyle(
                                    idx
                                  )}`}
                                >
                                  {(order.user?.name || "O").charAt(0).toUpperCase()}
                                </span>
                                <span className="min-w-0">
                                  <span className="block font-semibold text-[#14171F] group-hover:text-[#5B4FE9] text-[13px]">
                                    Order #{order.id}
                                  </span>
                                  <span className="block text-[11px] text-[#9CA3AF]">
                                    ORD-{order.id}
                                  </span>
                                </span>
                              </Link>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#14171F] text-[13px] truncate max-w-40">
                                {order.user?.name || `Customer #${order.user_id}`}
                              </p>
                              <p className="text-[11px] text-[#9CA3AF] truncate max-w-40">
                                {order.user?.email || order.shipping_address || "Direct"}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 tabular-nums">
                              <p className="font-semibold text-[#14171F] text-[13px]">
                                {formatUsd(totalNum)}
                              </p>
                              <p className="text-[11px] text-[#9CA3AF]">
                                {itemCount} {itemCount === 1 ? "item" : "items"}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-[12.5px] font-semibold capitalize ${getOrderTone(
                                  order.status
                                )}`}
                              >
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3.5 pl-4 text-right tabular-nums">
                              <p className="text-[12.5px] font-semibold text-[#12A150]">
                                +{formatUsd(totalNum)}
                              </p>
                              <p className="text-[11px] text-[#9CA3AF] capitalize">
                                {order.payment_status || order.payment_method || "Recorded"}
                              </p>
                            </td>
                            <td className="py-3.5 pl-2 text-right">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                aria-label={`View order ${order.id}`}
                                className="p-1.5 rounded-lg text-[#8C93A3] hover:text-[#14171F] hover:bg-white inline-flex"
                              >
                                <MoreVertical size={15} aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center">
                  <div className="w-11 h-11 rounded-2xl bg-white border border-[#EEEFF4] flex items-center justify-center mx-auto mb-3">
                    <ShoppingBag size={20} className="text-[#9CA3AF]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#374151]">
                    No orders placed yet
                  </p>
                  <p className="text-xs text-[#8C93A3] mt-1 max-w-xs mx-auto">
                    Customer orders from web and mobile appear here automatically
                  </p>
                </div>
              )
            ) : topProducts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11.5px] text-[#9CA3AF] border-b border-[#E8EAF0]">
                      <th scope="col" className="font-medium pb-3 pr-4">
                        Product
                      </th>
                      <th scope="col" className="font-medium pb-3 px-4">
                        Category
                      </th>
                      <th scope="col" className="font-medium pb-3 px-4">
                        Price
                      </th>
                      <th scope="col" className="font-medium pb-3 px-4">
                        Stock
                      </th>
                      <th scope="col" className="font-medium pb-3 pl-4 text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBEDF3]">
                    {topProducts.map((p) => {
                      const price =
                        typeof p.price === "number"
                          ? p.price
                          : parseFloat(p.price || "0");
                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-white/70 transition-colors"
                        >
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-white border border-[#E5E7EB] overflow-hidden shrink-0 flex items-center justify-center">
                                {p.image_url ? (
                                  <img
                                    src={p.image_url}
                                    alt={p.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Package
                                    size={15}
                                    className="text-[#8C93A3]"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-[#14171F] text-[13px] truncate max-w-44">
                                  {p.name}
                                </p>
                                <p className="text-[11px] text-[#9CA3AF]">
                                  SKU #{p.id}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[12.5px] text-[#525866]">
                            {p.category?.name || "General"}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#14171F] text-[13px] tabular-nums">
                            ${price.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums">
                            <span
                              className={`text-[12.5px] font-semibold ${
                                p.stock === 0
                                  ? "text-[#E11D48]"
                                  : p.stock < 10
                                  ? "text-[#D97706]"
                                  : "text-[#12A150]"
                              }`}
                            >
                              {p.stock === 0 ? "Out of stock" : `${p.stock} units`}
                            </span>
                          </td>
                          <td className="py-3.5 pl-4 text-right">
                            <Link
                              href={`/admin/products/${p.id}`}
                              className="text-xs font-semibold text-[#5B4FE9] hover:underline"
                            >
                              Edit
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-sm font-semibold text-[#374151]">
                  No products in catalog
                </p>
                <Link
                  href="/admin/products/create"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#5B4FE9] px-3.5 py-2 rounded-[10px]"
                >
                  <Plus size={14} aria-hidden="true" /> Create First Product
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* ==================== RIGHT COLUMN (4 Cols) ==================== */}
        <div className="xl:col-span-4 space-y-3.5">
          {/* 1. Category Allocation Semi-Circular Tick Gauge (Matches "Assets Allocation") */}
          <div className="bg-[#F6F7FA] rounded-[20px] p-4 border border-[#EFF0F5]">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-[15px] font-bold text-[#14171F]">
                Catalog Allocation
              </h2>
              <Link
                href="/admin/categories"
                aria-label="Manage categories"
                className="w-7 h-7 rounded-full bg-white border border-[#E6E8EF] hover:border-[#635BFF]/40 flex items-center justify-center text-[#374151] shadow-2xs transition-colors"
              >
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {categoryAllocation.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11.5px] mb-0.5">
                {categoryAllocation.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 min-w-0"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 text-[#525866] font-medium">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span
                      className="font-semibold tabular-nums shrink-0"
                      style={{ color: item.color }}
                    >
                      {item.share}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#8C93A3] mb-2">
                Category shares calculate automatically once products are added
              </p>
            )}

            <RadialTickGauge
              segments={categoryAllocation}
              centerLabel="Total Revenue"
              centerValue={totalRevenueFormatted}
            />
          </div>

          {/* 2. Top Products Ranked List (Matches "Top Holdings") */}
          <div className="bg-[#F6F7FA] rounded-[20px] p-4 border border-[#EFF0F5]">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-[15px] font-bold text-[#14171F]">Top Products</h2>
              <Link
                href="/admin/products"
                aria-label="View all products"
                className="w-7 h-7 rounded-full bg-white border border-[#E6E8EF] hover:border-[#635BFF]/40 flex items-center justify-center text-[#374151] shadow-2xs transition-colors"
              >
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {topProducts.length === 0 ? (
              <p className="text-xs text-[#8C93A3] py-6 text-center">
                {catalogLoading ? "Loading catalog…" : "No products available yet"}
              </p>
            ) : (
              <div>
                <div className="grid grid-cols-12 text-[11px] font-medium text-[#9CA3AF] pb-1.5 border-b border-[#E8EAF0]">
                  <span className="col-span-6">Product</span>
                  <span className="col-span-3 text-right">Price</span>
                  <span className="col-span-3 text-right">Stock</span>
                </div>
                <div className="divide-y divide-[#ECEDF3]">
                  {topProducts.slice(0, 5).map((p, idx) => {
                    const price =
                      typeof p.price === "number"
                        ? p.price
                        : parseFloat(p.price || "0");
                    return (
                      <Link
                        key={p.id}
                        href={`/admin/products/${p.id}`}
                        className="grid grid-cols-12 items-center py-2 text-[12px] hover:bg-white/60 rounded-lg px-1 -mx-1 transition-colors"
                      >
                        <span className="col-span-6 flex items-center gap-2 min-w-0 pr-2">
                          <span
                            className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 overflow-hidden ${getOrderAvatarStyle(
                              idx
                            )}`}
                          >
                            {p.image_url ? (
                              <img
                                src={p.image_url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              p.name.charAt(0).toUpperCase()
                            )}
                          </span>
                          <span className="font-semibold text-[#14171F] truncate">
                            {p.name}
                          </span>
                        </span>
                        <span className="col-span-3 text-right font-semibold text-[#14171F] tabular-nums">
                          {formatUsd(price)}
                        </span>
                        <span
                          className={`col-span-3 text-right text-[11px] font-semibold tabular-nums ${
                            p.stock === 0
                              ? "text-[#E11D48]"
                              : p.stock < 10
                              ? "text-[#D97706]"
                              : "text-[#12A150]"
                          }`}
                        >
                          {p.stock === 0 ? "Out" : `+${p.stock}`}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 3. Performance / Operations Summary 2x2 Bento + Schedule Switcher */}
          <div className="bg-[#F6F7FA] rounded-[20px] p-4 border border-[#EFF0F5] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#14171F]">
                Performance Summary
              </h2>
              <button
                type="button"
                onClick={() =>
                  setSummaryTab((prev) =>
                    prev === "summary" ? "schedule" : "summary"
                  )
                }
                className="px-2.5 py-1 rounded-[8px] bg-white border border-[#E5E7EB] text-[11.5px] font-semibold text-[#374151] hover:bg-[#F8F9FB] shadow-2xs cursor-pointer"
              >
                {summaryTab === "summary" ? "Schedule ▾" : "Summary ▾"}
              </button>
            </div>

            {summaryTab === "summary" ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white rounded-[14px] p-3.5 border border-[#EEEFF4] flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[10px] bg-[#16B364] text-white flex items-center justify-center shrink-0">
                    <TrendingUp size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#8C93A3] truncate">Fulfillment</p>
                    <p className="text-[15px] font-bold text-[#14171F] tabular-nums">
                      {fulfillmentRate}
                    </p>
                  </div>
                </div>

                <Link
                  href="/admin/orders"
                  className="bg-white rounded-[14px] p-3.5 border border-[#EEEFF4] hover:border-[#635BFF]/35 flex items-center gap-3 transition-colors"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#635BFF] text-white flex items-center justify-center shrink-0">
                    <ShoppingCart size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#8C93A3] truncate">Open Orders</p>
                    <p className="text-[15px] font-bold text-[#14171F] tabular-nums">
                      {stats?.pending_orders_count ?? 0}
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/inventory"
                  className="bg-white rounded-[14px] p-3.5 border border-[#EEEFF4] hover:border-[#635BFF]/35 flex items-center gap-3 transition-colors"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#F5841F] text-white flex items-center justify-center shrink-0">
                    <Clock size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#8C93A3] truncate">Low Stock</p>
                    <p className="text-[15px] font-bold text-[#14171F] tabular-nums">
                      {stats?.low_stock_count ?? 0} items
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/categories"
                  className="bg-white rounded-[14px] p-3.5 border border-[#EEEFF4] hover:border-[#635BFF]/35 flex items-center gap-3 transition-colors"
                >
                  <div className="w-9 h-9 rounded-[10px] bg-[#3B82F6] text-white flex items-center justify-center shrink-0">
                    <Layers size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#8C93A3] truncate">PostgreSQL</p>
                    <p className="text-[15px] font-bold text-[#12A150]">Online</p>
                  </div>
                </Link>
              </div>
            ) : (
              <div className="bg-white rounded-[14px] p-3.5 border border-[#EEEFF4] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#14171F]">
                    {monthNames[currentMonth]} {currentYear}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarDate(new Date(currentYear, currentMonth - 1, 1))
                      }
                      aria-label="Previous month"
                      className="p-1 rounded-md hover:bg-[#F6F7FA] text-[#525866] cursor-pointer"
                    >
                      <ChevronLeft size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const t = new Date();
                        setCalendarDate(t);
                        setSelectedDate(t);
                      }}
                      className="px-2 py-0.5 text-[11px] font-semibold text-[#5B4FE9] hover:bg-[#F1F0FF] rounded-md cursor-pointer"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarDate(new Date(currentYear, currentMonth + 1, 1))
                      }
                      aria-label="Next month"
                      className="p-1 rounded-md hover:bg-[#F6F7FA] text-[#525866] cursor-pointer"
                    >
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 text-center">
                  {dayNames.map((d) => (
                    <span
                      key={d}
                      className="text-[10.5px] font-semibold text-[#9CA3AF] py-0.5"
                    >
                      {d}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {calendarDays.map((item, idx) => {
                    const selected = isSelected(item.date);
                    const today = isToday(item.date);
                    return (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => setSelectedDate(item.date)}
                        className={`h-7 w-7 mx-auto rounded-lg text-[11px] font-semibold flex items-center justify-center cursor-pointer ${
                          selected
                            ? "bg-[#5B4FE9] text-white"
                            : today
                            ? "bg-[#F1F0FF] text-[#5B4FE9]"
                            : item.isCurrentMonth
                            ? "text-[#374151] hover:bg-[#F6F7FA]"
                            : "text-[#CBD5E1]"
                        }`}
                      >
                        {item.day}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-[#F0F1F5] flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 text-[#525866]">
                    <Database size={12} className="text-[#5B4FE9]" aria-hidden="true" />
                    <a
                      href={API_DOCS_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#5B4FE9] hover:underline"
                    >
                      Swagger API ↗
                    </a>
                  </span>
                  <Link
                    href="/admin/categories/create"
                    className="font-semibold text-[#525866] hover:text-[#14171F] inline-flex items-center gap-1"
                  >
                    <FolderOpen size={12} aria-hidden="true" /> New Category
                  </Link>
                </div>
              </div>
            )}

            <Link
              href="/admin/analytics"
              className="w-full py-2.5 px-4 rounded-[12px] bg-white hover:bg-[#F8F9FB] border border-[#E5E7EB] text-[12.5px] font-semibold text-[#374151] flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
            >
              <span>See Full Analytics</span>
              <ArrowUpRight size={14} className="text-[#6B7280]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
