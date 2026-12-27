"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  Download,
  TrendingUp,
  Calendar,
  Loader2,
  Package,
  RefreshCw,
  ShoppingCart,
  DollarSign,
} from "lucide-react";
import { ordersApi, productsApi, reportsApi, ApiOrder } from "@/lib/api";
import {
  ANALYTICS_RANGE_DAYS,
  summarizeAnalyticsPeriod,
  type AnalyticsDateRange,
} from "@/lib/analytics-utils";
import { triggerFileDownload, type ExportFormat } from "@/lib/export-download";

const RANGE_LABELS: Record<AnalyticsDateRange, string> = {
  "7days": "Last 7 days",
  "30days": "Last 30 days",
  "90days": "Last 90 days",
  all: "All time",
};

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>("30days");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [productTotal, setProductTotal] = useState(0);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [ordersRes, productsRes] = await Promise.all([
        ordersApi.listAll(),
        productsApi.list({ page: 1, limit: 1 }),
      ]);

      if (!ordersRes.success || !Array.isArray(ordersRes.data)) {
        throw new Error(ordersRes.message || "Unable to load order analytics.");
      }
      setOrders(ordersRes.data);
      if (productsRes.success && productsRes.data) {
        setProductTotal(productsRes.data.total ?? productsRes.data.items.length);
      }
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load analytics from server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleExportAnalytics = async (format: ExportFormat) => {
    setExportingFormat(format);
    try {
      const days = ANALYTICS_RANGE_DAYS[dateRange] ?? 3650;
      const file = await reportsApi.exportExecutive({ format, days });
      triggerFileDownload(file);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to export analytics.");
    } finally {
      setExportingFormat(null);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const period = useMemo(
    () => summarizeAnalyticsPeriod(orders, dateRange),
    [orders, dateRange]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14171F]">Store Analytics</h1>
          <p className="text-sm text-[#8C93A3] mt-1">
            Order conversion and revenue breakdown ({RANGE_LABELS[dateRange]})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Calendar
              size={16}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <label htmlFor="analytics-date-range" className="sr-only">
              Select analytics date range
            </label>
            <select
              id="analytics-date-range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as AnalyticsDateRange)}
              className="pl-9 pr-8 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#635BFF]/25 focus:border-[#5B4FE9] appearance-none"
            >
              <option value="7days">Last 7 days</option>
              <option value="30days">Last 30 days</option>
              <option value="90days">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => void handleExportAnalytics("csv")}
            disabled={exportingFormat !== null}
            className="inline-flex min-h-10 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            <Download size={14} aria-hidden="true" />
            {exportingFormat === "csv" ? "Exporting..." : "Export CSV"}
          </button>

          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={loading}
            aria-label="Refresh analytics"
            className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center text-[#5B4FE9]">
          <Loader2 size={36} className="animate-spin mb-3" aria-hidden="true" />
          <p className="text-sm font-medium text-gray-600">
            Calculating analytics from PostgreSQL...
          </p>
        </div>
      ) : loadError ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
          <AlertCircle size={24} className="mx-auto text-rose-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-rose-800">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#8C93A3]">Gross Sales</span>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <DollarSign size={20} aria-hidden="true" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#14171F] mt-2">
                ${period.grossRevenue.toFixed(2)}
              </p>
              <p className="text-xs text-emerald-600 font-medium mt-1">
                {period.activeOrders.length} active orders ({RANGE_LABELS[dateRange]})
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#8C93A3]">Total Orders</span>
                <div className="w-10 h-10 rounded-xl bg-[#F1F0FF] text-[#5B4FE9] flex items-center justify-center">
                  <ShoppingCart size={20} aria-hidden="true" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#14171F] mt-2">{period.totalOrders}</p>
              <p className="text-xs text-[#5B4FE9] font-medium mt-1">
                {period.cancelledCount} cancelled in period
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#8C93A3]">Avg. Order Value</span>
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <TrendingUp size={20} aria-hidden="true" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#14171F] mt-2">
                ${period.avgOrderValue.toFixed(2)}
              </p>
              <p className="text-xs text-purple-600 font-medium mt-1">
                Per non-cancelled order
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#8C93A3]">Catalog Size</span>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Package size={20} aria-hidden="true" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#14171F] mt-2 tabular-nums">
                {productTotal} Items
              </p>
              <p className="text-xs text-amber-600 font-medium mt-1">Total catalog inventory</p>
            </div>
          </div>

          {/* Daily Revenue Bar Chart */}
          <div className="bg-white rounded-[20px] border border-[#ECEDF2] shadow-[0_1px_3px_rgba(16,24,40,0.02)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 size={18} className="text-[#5B4FE9]" aria-hidden="true" />
                <h2 className="font-semibold text-[#14171F]">
                  Daily Revenue Trend ({RANGE_LABELS[dateRange]})
                </h2>
              </div>
              <span className="text-xs text-[#8C93A3]">
                Up to last 14 active days
              </span>
            </div>
            {period.dailySeries.length === 0 ? (
              <p className="text-sm text-[#8C93A3] py-10 text-center">
                No non-cancelled revenue recorded in this period.
              </p>
            ) : (
              <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 items-end h-44 pt-6">
                {(() => {
                  const maxRev = Math.max(...period.dailySeries.map((d) => d.revenue), 1);
                  return period.dailySeries.map((pt) => {
                    const pct = Math.max(8, Math.round((pt.revenue / maxRev) * 100));
                    return (
                      <div
                        key={pt.date}
                        className="group flex flex-col items-center justify-end h-full gap-1.5"
                      >
                        <span className="text-[10px] font-semibold text-[#5B4FE9] opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                          ${pt.revenue.toFixed(0)}
                        </span>
                        <div className="w-full max-w-8 flex-1 flex items-end">
                          <div
                            title={`${pt.date}: $${pt.revenue.toFixed(2)} (${pt.orders} order${pt.orders === 1 ? "" : "s"})`}
                            style={{ height: `${pct}%` }}
                            className="w-full rounded-t-lg bg-linear-to-t from-[#5B4FE9] to-[#8B83FF] group-hover:from-[#4E43DC] group-hover:to-[#635BFF] transition-all"
                          />
                        </div>
                        <span className="text-[10px] font-mono text-[#8C93A3]">{pt.label}</span>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </div>

          {/* Breakdown & Top Selling Items */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Selling Products in Period */}
            <div className="bg-white rounded-[20px] border border-[#ECEDF2] shadow-[0_1px_3px_rgba(16,24,40,0.02)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[#14171F]">
                  Top Selling Products ({RANGE_LABELS[dateRange]})
                </h2>
                <Link
                  href="/admin/products"
                  className="text-xs font-semibold text-[#5B4FE9] hover:underline"
                >
                  View All Products →
                </Link>
              </div>

              {period.topProducts.length === 0 ? (
                <p className="text-sm text-[#8C93A3] py-8 text-center">
                  No non-cancelled product sales recorded in this date window.
                </p>
              ) : (
                <div className="divide-y divide-[#F0F1F5]">
                  {period.topProducts.map((item) => (
                    <div
                      key={`${item.productId ?? "x"}-${item.productName}`}
                      className="py-3 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#14171F]">{item.productName}</p>
                        <p className="text-xs text-gray-400">{item.unitsSold} units sold</p>
                      </div>
                      <span className="font-semibold text-[#14171F] text-sm">
                        ${item.revenue.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Order Fulfillment Status Breakdown */}
            <div className="bg-white rounded-[20px] border border-[#ECEDF2] shadow-[0_1px_3px_rgba(16,24,40,0.02)] p-6 space-y-4">
              <h2 className="font-semibold text-[#14171F]">
                Order Fulfillment Distribution ({RANGE_LABELS[dateRange]})
              </h2>
              <div className="space-y-3 pt-2">
                {[
                  {
                    status: "Delivered",
                    count: period.filteredOrders.filter((o) => o.status === "delivered").length,
                    color: "bg-emerald-500",
                  },
                  {
                    status: "Shipped",
                    count: period.filteredOrders.filter((o) => o.status === "shipped").length,
                    color: "bg-indigo-500",
                  },
                  {
                    status: "Processing",
                    count: period.filteredOrders.filter((o) => o.status === "processing").length,
                    color: "bg-blue-500",
                  },
                  {
                    status: "Pending",
                    count: period.filteredOrders.filter((o) => o.status === "pending").length,
                    color: "bg-amber-500",
                  },
                  {
                    status: "Cancelled",
                    count: period.cancelledCount,
                    color: "bg-red-500",
                  },
                ].map((item) => {
                  const percent =
                    period.totalOrders > 0
                      ? ((item.count / period.totalOrders) * 100).toFixed(1)
                      : "0";
                  return (
                    <div key={item.status} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-gray-700">{item.status}</span>
                        <span className="text-[#8C93A3]">
                          {item.count} orders ({percent}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.color} rounded-full transition-all`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
