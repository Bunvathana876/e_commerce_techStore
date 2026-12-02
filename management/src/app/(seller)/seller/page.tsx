"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Store,
  ShieldCheck,
  Package,
  AlertTriangle,
  ArrowUpRight,
  Clock,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { sellerApi, type ApiSellerDashboard } from "@/lib/api";
import { getAccessToken, isTokenExpired, logout } from "@/lib/auth";

function MiniSparkline({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 140 34" className="w-full h-8 mt-2.5" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16B364" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#16B364" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M 0 24 C 24 22, 36 16, 56 18 C 76 20, 92 10, 114 12 C 126 13, 134 7, 140 6 L 140 34 L 0 34 Z"
        fill={`url(#${id})`}
      />
      <path
        d="M 0 24 C 24 22, 36 16, 56 18 C 76 20, 92 10, 114 12 C 126 13, 134 7, 140 6"
        fill="none"
        stroke="#16B364"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function SellerDashboardPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<ApiSellerDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const token = getAccessToken();
    if (!token || isTokenExpired(token)) {
      logout();
      router.replace(`/login?redirect=${encodeURIComponent("/seller")}&expired=true`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await sellerApi.getDashboard();
      if (res.success && res.data) {
        setDashboard(res.data);
      } else {
        setError(res.message || "Unable to load seller dashboard.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to fetch seller dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const orderShares = useMemo(() => {
    if (!dashboard) return [];
    const total = Math.max(1, dashboard.total_orders);
    return [
      {
        label: "Delivered",
        count: dashboard.delivered_orders,
        pct: ((dashboard.delivered_orders / total) * 100).toFixed(1),
        color: "#16B364",
      },
      {
        label: "Shipped",
        count: dashboard.shipped_orders,
        pct: ((dashboard.shipped_orders / total) * 100).toFixed(1),
        color: "#635BFF",
      },
      {
        label: "Processing",
        count: dashboard.processing_orders,
        pct: ((dashboard.processing_orders / total) * 100).toFixed(1),
        color: "#3B82F6",
      },
      {
        label: "Pending",
        count: dashboard.pending_orders,
        pct: ((dashboard.pending_orders / total) * 100).toFixed(1),
        color: "#F5841F",
      },
    ];
  }, [dashboard]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[340px] gap-3">
        <div className="w-8 h-8 border-3 border-[#5B4FE9] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-[#8C93A3]">
          Loading your store dashboard…
        </p>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <XCircle size={26} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-[#14171F]">
          Unable to load Seller Dashboard
        </h1>
        <p className="text-sm text-[#8C93A3]">{error || "Store data unavailable."}</p>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[11px] bg-[#5B4FE9] hover:bg-[#4E43DC] text-white text-sm font-semibold transition cursor-pointer"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Retry
        </button>
      </div>
    );
  }

  const pendingActionCount = dashboard.pending_orders + dashboard.processing_orders;
  const stockAlertsCount =
    dashboard.low_stock_products_count + dashboard.out_of_stock_products_count;

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto pb-8">
      {/* Editorial Header Row (Zentra Style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#14171F]">
              {dashboard.store_name}
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F7EF] text-[#12A150] text-[11px] font-semibold">
              <ShieldCheck size={12} aria-hidden="true" />
              {dashboard.store_status}
            </span>
          </div>
          <p className="text-[13px] text-[#8C93A3] mt-0.5">
            Rating {Number(dashboard.rating).toFixed(2)} ★ · {pendingActionCount} order(s) awaiting fulfillment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/seller/orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-linear-to-r from-[#5B4FE9] via-[#635BFF] to-[#6E63FF] hover:from-[#4E43DC] hover:to-[#5B4FE9] text-white text-[12.5px] font-semibold shadow-[0_6px_16px_-2px_rgba(91,79,233,0.34)] transition-all"
          >
            <span>Manage Orders</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[11px] bg-white hover:bg-[#F8F9FB] border border-[#E5E7EB] text-[#374151] text-[12.5px] font-medium shadow-2xs cursor-pointer"
          >
            <span>Refresh</span>
            <RefreshCw size={14} className="text-[#6B7280]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4-Card Sparkline Strip inside Zentra Soft Well */}
      <div className="bg-[#F6F7FA] rounded-[20px] p-2.5 border border-[#EFF0F5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] shadow-[0_1px_2px_rgba(16,24,40,0.02)]">
          <p className="text-[11.5px] font-medium text-[#8C93A3]">Gross Revenue</p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-[18px] font-bold text-[#14171F] tabular-nums">
              ${Number(dashboard.gross_revenue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-[11px] font-semibold text-[#12A150]">Live</span>
          </div>
          <MiniSparkline id="seller-rev" />
        </div>

        <Link
          href="/seller/orders"
          className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] hover:border-[#635BFF]/35 shadow-[0_1px_2px_rgba(16,24,40,0.02)] transition-colors block"
        >
          <p className="text-[11.5px] font-medium text-[#8C93A3]">Total Orders</p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-[18px] font-bold text-[#14171F] tabular-nums">
              {dashboard.total_orders}
            </span>
            <span className="text-[11px] font-semibold text-[#12A150] tabular-nums">
              {dashboard.delivered_orders} delivered
            </span>
          </div>
          <MiniSparkline id="seller-ord" />
        </Link>

        <Link
          href="/seller/products"
          className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] hover:border-[#635BFF]/35 shadow-[0_1px_2px_rgba(16,24,40,0.02)] transition-colors block"
        >
          <p className="text-[11.5px] font-medium text-[#8C93A3]">Catalog Products</p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-[18px] font-bold text-[#14171F] tabular-nums">
              {dashboard.total_products}
            </span>
            <span className="text-[11px] font-semibold text-[#12A150] tabular-nums">
              {dashboard.active_products} active
            </span>
          </div>
          <MiniSparkline id="seller-prod" />
        </Link>

        <Link
          href="/seller/products"
          className="bg-white rounded-[14px] p-4 border border-[#EEEFF4] hover:border-[#635BFF]/35 shadow-[0_1px_2px_rgba(16,24,40,0.02)] transition-colors block"
        >
          <p className="text-[11.5px] font-medium text-[#8C93A3]">Stock Alerts</p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-[18px] font-bold text-[#14171F] tabular-nums">
              {stockAlertsCount}
            </span>
            <span className="text-[11px] font-semibold text-[#D97706] tabular-nums">
              {dashboard.out_of_stock_products_count} out
            </span>
          </div>
          <MiniSparkline id="seller-stk" />
        </Link>
      </div>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: Recent Store Orders */}
        <div className="xl:col-span-8 bg-[#F6F7FA] rounded-[20px] p-5 border border-[#EFF0F5]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#14171F]">
                Recent Store Orders
              </h2>
              <p className="text-xs text-[#8C93A3] mt-0.5">
                Latest orders containing products from your store
              </p>
            </div>
            <Link
              href="/seller/orders"
              className="px-3.5 py-1.5 rounded-[10px] bg-white hover:bg-[#F8F9FB] border border-[#E5E7EB] text-xs font-semibold text-[#14171F] shadow-2xs"
            >
              View More
            </Link>
          </div>

          {dashboard.recent_orders.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#8C93A3]">
              No customer orders have been placed for your products yet
            </div>
          ) : (
            <div className="divide-y divide-[#EBEDF3]">
              {dashboard.recent_orders.map((order) => (
                <div
                  key={order.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-white/70 rounded-xl px-2 -mx-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#635BFF] text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {(order.user?.name || "S").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#14171F] text-[13px]">
                          Order #{order.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold capitalize bg-[#F1F0FF] text-[#5B4FE9]">
                          {order.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#8C93A3] mt-0.5 truncate">
                        {order.user?.name || `Customer #${order.user_id}`} ·{" "}
                        {order.seller_items.length} store item(s)
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="font-bold text-[#14171F] text-[13px]">
                      ${Number(order.seller_subtotal).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 4 Cols: Fulfillment Breakdown + Inventory Watch */}
        <div className="xl:col-span-4 space-y-5">
          {/* Fulfillment Distribution */}
          <div className="bg-[#F6F7FA] rounded-[20px] p-5 border border-[#EFF0F5] space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#14171F]">
                Fulfillment Split
              </h2>
              <Link
                href="/seller/orders"
                aria-label="Open store orders"
                className="w-7 h-7 rounded-full bg-white border border-[#E6E8EF] flex items-center justify-center text-[#374151]"
              >
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {orderShares.map((s) => (
                <div
                  key={s.label}
                  className="bg-white rounded-[14px] p-3 border border-[#EEEFF4]"
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-[#8C93A3]">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>{s.label}</span>
                  </div>
                  <div className="flex items-baseline justify-between mt-1.5 tabular-nums">
                    <span className="text-[15px] font-bold text-[#14171F]">
                      {s.count}
                    </span>
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: s.color }}
                    >
                      {s.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/seller/store"
                className="bg-white rounded-[14px] p-3 border border-[#EEEFF4] hover:border-[#635BFF]/35 flex items-center gap-2.5 transition-colors"
              >
                <div className="w-8 h-8 rounded-[9px] bg-[#635BFF] text-white flex items-center justify-center shrink-0">
                  <Store size={15} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] text-[#8C93A3]">Store Rating</p>
                  <p className="text-[13.5px] font-bold text-[#14171F] tabular-nums">
                    {Number(dashboard.rating).toFixed(2)} ★
                  </p>
                </div>
              </Link>

              <Link
                href="/seller/orders"
                className="bg-white rounded-[14px] p-3 border border-[#EEEFF4] hover:border-[#635BFF]/35 flex items-center gap-2.5 transition-colors"
              >
                <div className="w-8 h-8 rounded-[9px] bg-[#F5841F] text-white flex items-center justify-center shrink-0">
                  <Clock size={15} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] text-[#8C93A3]">Open Queue</p>
                  <p className="text-[13.5px] font-bold text-[#14171F] tabular-nums">
                    {pendingActionCount}
                  </p>
                </div>
              </Link>
            </div>
          </div>

          {/* Inventory Watch */}
          <div className="bg-[#F6F7FA] rounded-[20px] p-5 border border-[#EFF0F5]">
            <div className="flex items-center justify-between mb-3.5">
              <div>
                <h2 className="text-[15px] font-bold text-[#14171F]">
                  Inventory Watch
                </h2>
                <p className="text-xs text-[#8C93A3]">
                  Products needing replenishment
                </p>
              </div>
              <Link
                href="/seller/products"
                aria-label="Open seller catalog"
                className="w-7 h-7 rounded-full bg-white border border-[#E6E8EF] flex items-center justify-center text-[#374151]"
              >
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {dashboard.low_stock_items.length === 0 ? (
              <div className="py-6 text-center space-y-2 bg-white rounded-[14px] border border-[#EEEFF4]">
                <CheckCircle2
                  size={22}
                  className="text-[#16B364] mx-auto"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-[#14171F]">
                  All products healthy
                </p>
                <p className="text-xs text-[#8C93A3]">
                  Every product has 10+ units in stock
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EBEDF3]">
                {dashboard.low_stock_items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0">
                        {item.stock <= 0 ? (
                          <AlertTriangle
                            size={13}
                            className="text-[#E11D48]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Package
                            size={13}
                            className="text-[#D97706]"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#14171F] truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#8C93A3] tabular-nums">
                          ${Number(item.price).toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 tabular-nums ${
                        item.stock <= 0
                          ? "bg-rose-50 text-[#E11D48]"
                          : "bg-amber-50 text-[#D97706]"
                      }`}
                    >
                      {item.stock <= 0 ? "Out of Stock" : `${item.stock} left`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
