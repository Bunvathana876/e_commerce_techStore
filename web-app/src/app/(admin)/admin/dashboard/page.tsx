"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Users,
  ShoppingCart,
  Package,
  DollarSign,
  ArrowUpRight,
  RefreshCw,
  Eye,
  Database,
  Plus,
  ShoppingBag,
  FolderOpen,
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  statsApi,
  productsApi,
  ordersApi,
  DashboardStats,
  ApiProduct,
  ApiOrder,
} from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { resolveProductImage } from "@/lib/store-catalog";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [topProducts, setTopProducts] = useState<ApiProduct[]>([]);
  const [recentOrders, setRecentOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const user = getCurrentUser();

  // Calendar State
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Dynamic Greeting based on time of day
  const [greeting, setGreeting] = useState<{ text: string; subtext: string }>({
    text: "Good day",
    subtext: "Here is what is happening across your store today.",
  });

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) {
      setGreeting({
        text: "Good morning",
        subtext: "Review your store's current metrics, recent orders, and stock levels.",
      });
    } else if (hour >= 12 && hour < 17) {
      setGreeting({
        text: "Good afternoon",
        subtext: "Track incoming customer orders and catalog inventory across channels.",
      });
    } else if (hour >= 17 && hour < 22) {
      setGreeting({
        text: "Good evening",
        subtext: "Review today's revenue, order statuses, and stock updates.",
      });
    } else {
      setGreeting({
        text: "Good night",
        subtext: "Your store is online—here is the latest operational summary.",
      });
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, prodRes, ordersRes] = await Promise.all([
        statsApi.getOverview(),
        productsApi.list({ limit: 6, sort: "popular" }),
        ordersApi.listAll({ limit: 5 }),
      ]);
      setStats(statsRes.data);
      setTopProducts(prodRes.data?.items || []);
      setRecentOrders((ordersRes.data || []).slice(0, 5));
    } catch (err) {
      console.error("Failed to load dashboard statistics:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Calendar Calculations
  const currentYear = calendarDate.getFullYear();
  const currentMonth = calendarDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const dayNames = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

    const days: { day: number; isCurrentMonth: boolean; date: Date }[] = [];

    // Previous month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      days.push({
        day: dayNum,
        isCurrentMonth: false,
        date: new Date(currentYear, currentMonth - 1, dayNum),
      });
    }

    // Current month days
    for (let i = 1; i <= daysInCurrentMonth; i++) {
      days.push({
        day: i,
        isCurrentMonth: true,
        date: new Date(currentYear, currentMonth, i),
      });
    }

    // Next month padding to fill complete 5-6 weeks grid (35 or 42 slots)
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

  const prevMonth = () => {
    setCalendarDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const nextMonth = () => {
    setCalendarDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const jumpToToday = () => {
    const today = new Date();
    setCalendarDate(today);
    setSelectedDate(today);
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isSelected = (date: Date) => {
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

  const getStatusBadge = (status: string) => {
    const s = (status || "pending").toLowerCase();
    switch (s) {
      case "delivered":
      case "completed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "processing":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "shipped":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* ========== Operational Greeting Header ========== */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 md:p-7 text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/12 text-xs font-semibold text-slate-200 mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Store operations</span>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {greeting.text}, {user?.name || "Admin"}
            </h1>

            <p className="mt-1.5 text-slate-400 max-w-xl text-xs sm:text-sm leading-relaxed">
              {greeting.subtext}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={loading}
              className="px-4 py-2.5 bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.98] border border-white/12 text-white rounded-xl text-xs font-bold transition-[background-color,transform] duration-150 flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <Link
              href="/admin/products/create"
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs font-bold rounded-xl transition-[background-color,transform] duration-150 flex items-center gap-1.5"
            >
              <Plus size={15} /> Add Product
            </Link>
          </div>
        </div>
      </div>

      {/* ========== 5-Card Stats Overview Grid ========== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Total Revenue */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/85">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total revenue</p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1.5 tracking-tight tabular-nums">
                ${loading ? "—" : (stats?.total_revenue ?? 0).toFixed(2)}
              </h2>
            </div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 text-slate-700 flex items-center justify-center">
              <DollarSign size={18} />
            </div>
          </div>
          <p className="text-xs text-emerald-700 font-semibold mt-4 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Confirmed sales total
          </p>
        </div>

        {/* Total Orders */}
        <Link
          href="/admin/orders"
          className="bg-white rounded-2xl p-5 border border-slate-200/85 hover:border-slate-300 transition-colors block group"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Total orders</p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1.5 tracking-tight tabular-nums group-hover:text-blue-600 transition-colors">
                {loading ? "—" : stats?.total_orders ?? 0}
              </h2>
            </div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 text-slate-700 flex items-center justify-center">
              <ShoppingCart size={18} />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 text-xs tabular-nums">
            <span className="font-bold text-amber-700 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded-md">
              {stats?.pending_orders_count ?? 0} pending
            </span>
            <span className="text-slate-400">orders</span>
          </div>
        </Link>

        {/* Products in Catalog */}
        <Link
          href="/admin/products"
          className="bg-white rounded-2xl p-5 border border-slate-200/85 hover:border-slate-300 transition-colors block group"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Products</p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1.5 tracking-tight tabular-nums group-hover:text-blue-600 transition-colors">
                {loading ? "—" : stats?.total_products ?? 0}
              </h2>
            </div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 text-slate-700 flex items-center justify-center">
              <Package size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-4 tabular-nums">
            {stats?.low_stock_count ?? 0} low stock items
          </p>
        </Link>

        {/* Categories */}
        <Link
          href="/admin/categories"
          className="bg-white rounded-2xl p-5 border border-slate-200/85 hover:border-slate-300 transition-colors block group"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Categories</p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1.5 tracking-tight tabular-nums group-hover:text-blue-600 transition-colors">
                {loading ? "—" : stats?.total_categories ?? 0}
              </h2>
            </div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 text-slate-700 flex items-center justify-center">
              <FolderOpen size={18} />
            </div>
          </div>
          <p className="text-xs text-blue-600 font-semibold mt-4 flex items-center gap-1">
            Manage categories <ArrowUpRight size={12} />
          </p>
        </Link>

        {/* Users */}
        <Link
          href="/admin/customers"
          className="bg-white rounded-2xl p-5 border border-slate-200/85 hover:border-slate-300 transition-colors block group"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">Accounts</p>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-1.5 tracking-tight tabular-nums group-hover:text-blue-600 transition-colors">
                {loading ? "—" : stats?.total_users ?? 0}
              </h2>
            </div>
            <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/70 text-slate-700 flex items-center justify-center">
              <Users size={18} />
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-4">
            Customers, sellers & admins
          </p>
        </Link>
      </div>

      {/* ========== Main Content Grid ========== */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Recent Orders & Products Catalog */}
        <div className="xl:col-span-2 space-y-6">
          {/* Recent Orders Card */}
          <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h2 id="recent-orders-heading" className="font-bold text-slate-900 text-sm">
                  Recent Customer Orders
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest server-confirmed orders from web and mobile
                </p>
              </div>
              <Link
                href="/admin/orders"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div className="py-16 text-center text-slate-400 text-sm">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading orders...
              </div>
            ) : recentOrders.length > 0 ? (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="recent-orders-heading"
                className="overflow-x-auto"
              >
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-50">
                    <tr className="text-left text-slate-500 text-xs border-b border-slate-200/70">
                      <th scope="col" className="font-semibold px-6 py-3">Order ID</th>
                      <th scope="col" className="font-semibold px-6 py-3">Customer</th>
                      <th scope="col" className="font-semibold px-6 py-3">Items</th>
                      <th scope="col" className="font-semibold px-6 py-3">Total</th>
                      <th scope="col" className="font-semibold px-6 py-3">Status</th>
                      <th scope="col" className="font-semibold px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentOrders.map((order) => {
                      const totalNum =
                        typeof order.total === "number"
                          ? order.total
                          : parseFloat(order.total || "0");

                      return (
                        <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-3.5 tabular-nums whitespace-nowrap">
                            <Link
                              href={`/admin/orders/${order.id}`}
                              className="font-bold text-blue-600 hover:underline"
                            >
                              #ORD-{order.id}
                            </Link>
                          </td>
                          <td className="px-6 py-3.5">
                            <p className="font-semibold text-slate-900 truncate max-w-36">
                              {order.user?.name || `Customer #${order.user_id}`}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate max-w-36">
                              {order.user?.email || order.shipping_address}
                            </p>
                          </td>
                          <td className="px-6 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                            {order.items?.length || 1} {order.items?.length === 1 ? "item" : "items"}
                          </td>
                          <td className="px-6 py-3.5 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            ${totalNum.toFixed(2)}
                          </td>
                          <td className="px-6 py-3.5 whitespace-nowrap">
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border capitalize inline-block ${getStatusBadge(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right whitespace-nowrap">
                            <Link
                              href={`/admin/orders/${order.id}`}
                              aria-label={`View order ${order.id}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors inline-flex"
                              title="View Order"
                            >
                              <Eye size={16} />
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
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                  <ShoppingBag size={22} className="text-slate-400" />
                </div>
                <p className="text-sm font-semibold text-slate-700">No orders placed yet</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                  When orders are placed on mobile or web, they will appear here.
                </p>
              </div>
            )}
          </div>

          {/* Products in Catalog Preview */}
          <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h2 id="catalog-preview-heading" className="font-bold text-slate-900 text-sm">
                  Products Catalog Preview
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Active items in PostgreSQL inventory
                </p>
              </div>
              <Link
                href="/admin/products"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div className="py-16 text-center text-slate-400 text-sm">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Loading catalog...
              </div>
            ) : topProducts.length > 0 ? (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="catalog-preview-heading"
                className="overflow-x-auto"
              >
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-50">
                    <tr className="text-left text-slate-500 text-xs border-b border-slate-200/70">
                      <th scope="col" className="font-semibold px-6 py-3">Product</th>
                      <th scope="col" className="font-semibold px-6 py-3">Category</th>
                      <th scope="col" className="font-semibold px-6 py-3">Price</th>
                      <th scope="col" className="font-semibold px-6 py-3">Stock</th>
                      <th scope="col" className="font-semibold px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topProducts.map((p) => {
                      const price = typeof p.price === "number" ? p.price : parseFloat(p.price || "0");
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center border border-slate-200/70">
                                {p.image_url ? (
                                  <Image
                                    src={resolveProductImage(p)}
                                    alt={p.name}
                                    width={36}
                                    height={36}
                                    loading="lazy"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Package size={16} className="text-slate-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate max-w-44">{p.name}</p>
                                <p className="text-[11px] text-slate-400 tabular-nums">ID #{p.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                            {p.category?.name || "General"}
                          </td>
                          <td className="px-6 py-3.5 font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            ${price.toFixed(2)}
                          </td>
                          <td className="px-6 py-3.5 tabular-nums whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${
                                p.stock === 0
                                  ? "text-rose-600"
                                  : p.stock < 10
                                  ? "text-amber-700"
                                  : "text-slate-700"
                              }`}
                            >
                              {p.stock} units
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right whitespace-nowrap">
                            <Link
                              href={`/admin/products/${p.id}`}
                              className="text-xs font-semibold text-blue-600 hover:underline"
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
                <p className="text-sm font-semibold text-slate-700">No products in database</p>
                <Link
                  href="/admin/products/create"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-2 rounded-lg transition-colors"
                >
                  <Plus size={14} /> Create First Product
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): Calendar Widget & Hub */}
        <div className="space-y-6">
          {/* ========== Clean Mini Calendar Widget ========== */}
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200/70 text-slate-700 flex items-center justify-center">
                  <CalendarIcon size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm tabular-nums">
                    {monthNames[currentMonth]} {currentYear}
                  </h3>
                  <p className="text-[11px] text-slate-400">Store schedule</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Previous month"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="px-2 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Next month"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Days of week header */}
            <div className="grid grid-cols-7 text-center">
              {dayNames.map((d) => (
                <span key={d} className="text-[11px] font-bold text-slate-400 py-1">
                  {d}
                </span>
              ))}
            </div>

            {/* Dates Grid */}
            <div className="grid grid-cols-7 gap-1 text-center tabular-nums">
              {calendarDays.map((item, idx) => {
                const isSelectedDay = isSelected(item.date);
                const isTodayDay = isToday(item.date);

                return (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => setSelectedDate(item.date)}
                    className={`h-8 w-8 mx-auto rounded-lg text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer relative ${
                      isSelectedDay
                        ? "bg-slate-900 text-white"
                        : isTodayDay
                        ? "bg-blue-50 text-blue-700 font-bold border border-blue-200"
                        : item.isCurrentMonth
                        ? "text-slate-700 hover:bg-slate-100"
                        : "text-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {item.day}
                    {isTodayDay && !isSelectedDay && (
                      <span className="absolute bottom-1 w-1 h-1 rounded-full bg-blue-600" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Calendar Footer Info */}
            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
              <span className="font-semibold text-slate-700 tabular-nums">
                {selectedDate.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-md">
                Online
              </span>
            </div>
          </div>

          {/* Quick Actions Panel */}
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-3">
            <h2 className="font-bold text-slate-900 text-sm">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {[
                {
                  href: "/admin/products/create",
                  label: "New Product",
                  icon: Package,
                },
                {
                  href: "/admin/categories/create",
                  label: "New Category",
                  icon: FolderOpen,
                },
                {
                  href: "/admin/orders",
                  label: "Manage Orders",
                  icon: ShoppingCart,
                },
                {
                  href: "/admin/customers",
                  label: "Customers",
                  icon: Users,
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex flex-col items-center gap-2 p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/70 hover:border-slate-300 transition-colors text-center group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 text-slate-700 group-hover:text-blue-600 flex items-center justify-center transition-colors">
                      <Icon size={16} />
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {action.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Database & Infrastructure Live Info */}
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Database size={16} className="text-blue-600" />
              <span>System Services</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-slate-500">Database Engine</span>
                <span className="font-semibold text-slate-800 tabular-nums">PostgreSQL 16 (:5433)</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-slate-500">Backend API</span>
                <a
                  href="http://localhost:8000/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-blue-600 hover:underline flex items-center gap-1"
                >
                  OpenAPI Docs ↗
                </a>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <span className="text-slate-500">pgAdmin 4 GUI</span>
                <a
                  href="http://localhost:5050"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-blue-600 hover:underline flex items-center gap-1 tabular-nums"
                >
                  :5050 Web GUI ↗
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
