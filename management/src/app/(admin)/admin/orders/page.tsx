"use client";

import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Eye,
  ShoppingBag,
  RefreshCw,
  Clock,
  CheckCircle2,
  Trash2,
  DollarSign,
  AlertCircle,
  Download,
  Tag,
  X,
} from "lucide-react";
import { ordersApi, reportsApi, ApiOrder } from "@/lib/api";
import { triggerFileDownload, type ExportFormat } from "@/lib/export-download";
import { sumPaidRevenue } from "@/lib/analytics-utils";

const statusFilters = ["All", "pending", "processing", "shipped", "delivered", "cancelled"];

export default function OrdersPage() {
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [deleteModalId, setDeleteModalId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await ordersApi.listAll();
      if (!res.success || !Array.isArray(res.data)) throw new Error("Orders could not be loaded.");
      setOrders(res.data);
    } catch (err: unknown) {
      setOrders([]);
      setLoadError(err instanceof Error ? err.message : "Orders could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleExportOrders = async (format: ExportFormat) => {
    setExportingFormat(format);
    try {
      const file = await reportsApi.exportOrders({
        format,
        status: statusFilter !== "All" ? statusFilter : undefined,
        search: search.trim() || undefined,
      });
      triggerFileDownload(file);
      showToast(`Exported ${file.filename}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to export orders");
    } finally {
      setExportingFormat(null);
    }
  };

  const toggleSelectOrder = (orderId: number) => {
    setSelectedIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleBulkStatus = async (targetStatus: "processing" | "shipped" | "delivered") => {
    if (selectedIds.length === 0) return;
    setBulkUpdating(true);
    try {
      const res = await ordersApi.bulkUpdateStatus({
        order_ids: selectedIds,
        status: targetStatus,
        reason: "Admin bulk status update",
      });
      const updatedCount = res.data?.updated_count ?? 0;
      const failedCount = res.data?.failed?.length ?? 0;
      await loadOrders();
      setSelectedIds([]);
      if (failedCount > 0) {
        showToast(
          `Updated ${updatedCount} order(s) to ${targetStatus}. ${failedCount} skipped by status rules.`
        );
      } else {
        showToast(`Updated ${updatedCount} order(s) to ${targetStatus}.`);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Bulk status update failed");
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    setUpdatingId(orderId);
    try {
      await ordersApi.updateStatus(orderId, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      showToast(`Order #ORD-${orderId} status updated to ${newStatus}`);
    } catch (err: any) {
      showToast(err.message || "Failed to update order status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async () => {
    if (!deleteModalId) return;
    try {
      await ordersApi.delete(deleteModalId);
      setOrders((prev) => prev.filter((o) => o.id !== deleteModalId));
      showToast(`Order #ORD-${deleteModalId} cancelled and archived successfully`);
      setDeleteModalId(null);
    } catch (err: any) {
      showToast(err.message || "Failed to delete order");
    }
  };

  const filtered = orders.filter((order) => {
    const idStr = `#ORD-${order.id}`;
    const custName = order.user?.name || "";
    const custEmail = order.user?.email || "";
    const matchSearch =
      idStr.toLowerCase().includes(search.toLowerCase()) ||
      custName.toLowerCase().includes(search.toLowerCase()) ||
      custEmail.toLowerCase().includes(search.toLowerCase()) ||
      order.shipping_address?.toLowerCase().includes(search.toLowerCase()) ||
      order.payment_method?.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === "All" ||
      order.status?.toLowerCase() === statusFilter.toLowerCase();
    return matchSearch && matchStatus;
  });

  // Calculate metrics
  const totalRevenue = sumPaidRevenue(orders);

  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;

  const getStatusBadge = (status: string) => {
    const s = (status || "pending").toLowerCase();
    switch (s) {
      case "delivered":
      case "completed":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "processing":
        return "bg-[#F1F0FF] text-blue-700 border-blue-200";
      case "shipped":
        return "bg-[#F1F0FF] text-[#4E43DC] border-indigo-200";
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  if (loadError) {
    return (
      <div role="alert" className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        <h1 className="text-lg font-semibold">Could not load orders</h1>
        <p className="mt-2">{loadError}</p>
        <button type="button" onClick={() => void loadOrders()} className="mt-4 min-h-11 rounded-lg border border-red-300 bg-white px-4 font-semibold hover:bg-red-100">Retry loading</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 animate-fade-in text-sm font-medium">
          <CheckCircle2 size={18} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14171F]">Orders Management</h1>
          <p className="text-sm text-[#8C93A3] mt-1">
            Monitor, fulfill, bulk-update, and export customer orders
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void handleExportOrders("csv")}
            disabled={exportingFormat !== null}
            className="min-h-10 px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition flex items-center gap-2 text-xs font-semibold shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Download size={14} aria-hidden="true" />
            {exportingFormat === "csv" ? "Exporting..." : "Export CSV"}
          </button>
          <button
            type="button"
            onClick={() => void handleExportOrders("json")}
            disabled={exportingFormat !== null}
            className="min-h-10 px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition flex items-center gap-2 text-xs font-semibold shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Download size={14} aria-hidden="true" />
            {exportingFormat === "json" ? "Exporting..." : "Export JSON"}
          </button>
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="min-h-10 px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition flex items-center gap-2 text-xs font-semibold shadow-sm cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? "animate-spin text-[#5B4FE9]" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Total Orders</p>
            <p className="text-2xl font-bold text-[#14171F] mt-1">{orders.length}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F1F0FF] text-[#5B4FE9] flex items-center justify-center">
            <ShoppingBag size={20} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Pending Orders</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Delivered</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{deliveredCount}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Paid order revenue</p>
            <p className="text-2xl font-bold text-[#14171F] mt-1">${totalRevenue.toFixed(2)}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <DollarSign size={20} />
          </div>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="bg-white rounded-[20px] border border-[#ECEDF2] shadow-[0_1px_3px_rgba(16,24,40,0.02)] p-4 space-y-4">
        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Search by Order ID (#ORD-1), customer name, email, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-sm bg-[#F6F7FA] border border-[#E6E8EF] focus:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-[#635BFF]/25 focus:border-[#5B4FE9] transition"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {statusFilters.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-all capitalize ${
                statusFilter === status
                  ? "bg-[#5B4FE9] text-white shadow-sm"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100 border border-transparent"
              }`}
            >
              {status}
              {status !== "All" && (
                <span className="ml-1.5 opacity-80">
                  ({orders.filter((o) => o.status.toLowerCase() === status.toLowerCase()).length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk order actions"
          className="bg-[#14171F] text-white rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-[#5B4FE9] text-xs font-bold tabular-nums">
              {selectedIds.length}
            </span>
            <span>order{selectedIds.length === 1 ? "" : "s"} selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkUpdating}
              onClick={() => void handleBulkStatus("processing")}
              className="min-h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              Mark Processing
            </button>
            <button
              type="button"
              disabled={bulkUpdating}
              onClick={() => void handleBulkStatus("shipped")}
              className="min-h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              Mark Shipped
            </button>
            <button
              type="button"
              disabled={bulkUpdating}
              onClick={() => void handleBulkStatus("delivered")}
              className="min-h-9 px-3 rounded-lg bg-[#5B4FE9] hover:bg-[#4E43DC] text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              Mark Delivered
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              aria-label="Clear selected orders"
              className="min-h-9 px-2.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white rounded-[20px] border border-[#ECEDF2] shadow-[0_1px_3px_rgba(16,24,40,0.02)] overflow-hidden">
        {loading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-3 border-[#5B4FE9] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#8C93A3]">Loading orders...</p>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Orders data table"
            className="overflow-x-auto"
          >
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[#8C93A3] bg-[#F8F9FB] border-b border-[#ECEDF2]">
                  <th className="pl-5 pr-2 py-4 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all visible orders"
                      checked={
                        filtered.length > 0 &&
                        filtered.every((o) => selectedIds.includes(o.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(filtered.map((o) => o.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                      className="w-4 h-4 rounded border-gray-300 text-[#5B4FE9] focus:ring-[#5B4FE9] cursor-pointer"
                    />
                  </th>
                  <th className="font-medium px-6 py-4">Order ID</th>
                  <th className="font-medium px-6 py-4">Customer</th>
                  <th className="font-medium px-6 py-4">Items / Products</th>
                  <th className="font-medium px-6 py-4">Total</th>
                  <th className="font-medium px-6 py-4">Payment</th>
                  <th className="font-medium px-6 py-4">Status</th>
                  <th className="font-medium px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1F5]">
                {filtered.map((order) => {
                  const isRowSelected = selectedIds.includes(order.id);
                  const totalNum =
                    typeof order.total === "number"
                      ? order.total
                      : parseFloat(order.total || "0");
                  const dateStr = order.created_at
                    ? new Date(order.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Recent";

                  return (
                    <tr
                      key={order.id}
                      className={`transition-colors group ${
                        isRowSelected ? "bg-[#F7F6FF]" : "hover:bg-gray-50/60"
                      }`}
                    >
                      <td className="pl-5 pr-2 py-4">
                        <input
                          type="checkbox"
                          aria-label={`Select order #ORD-${order.id}`}
                          checked={isRowSelected}
                          onChange={() => toggleSelectOrder(order.id)}
                          className="w-4 h-4 rounded border-gray-300 text-[#5B4FE9] focus:ring-[#5B4FE9] cursor-pointer"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="font-bold text-[#5B4FE9] hover:underline flex items-center gap-1.5"
                        >
                          #ORD-{order.id}
                        </Link>
                        <p className="text-xs text-gray-400 mt-0.5">{dateStr}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 uppercase flex-shrink-0">
                            {order.user?.name ? order.user.name.charAt(0) : `U`}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#14171F] truncate">
                              {order.user?.name || `Customer #${order.user_id}`}
                            </p>
                            <p className="text-xs text-gray-400 truncate">
                              {order.user?.email || order.shipping_address}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        <span className="font-semibold text-gray-800">
                          {order.items?.length || 1} item{order.items && order.items.length > 1 ? "s" : ""}
                        </span>
                        {order.items && order.items.length > 0 && (
                          <p className="text-xs text-gray-400 truncate max-w-44 mt-0.5">
                            {order.items.map((it) => `${it.quantity}x ${it.product_name}`).join(", ")}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-[#14171F]">${totalNum.toFixed(2)}</p>
                        {order.coupon_code && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-0.5">
                            <Tag size={10} aria-hidden="true" />
                            {order.coupon_code}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-semibold text-gray-700 block">
                          {order.payment_method}
                        </span>
                        <span
                          className={`inline-block text-[10px] font-medium px-1.5 py-0.5 rounded capitalize mt-0.5 ${
                            order.payment_status === "paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : order.payment_status === "failed"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {order.payment_status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          aria-label={`Order #ORD-${order.id} status`}
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none capitalize transition cursor-pointer ${getStatusBadge(
                            order.status
                          )}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="p-2 rounded-lg text-gray-400 hover:text-[#5B4FE9] hover:bg-[#F1F0FF] transition"
                            title="View Order Details"
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            onClick={() => setDeleteModalId(order.id)}
                            className="p-2 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete Order"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty State */}
        {!loading && filtered.length === 0 && (
          <div className="py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="text-gray-300" size={32} />
            </div>
            <p className="text-gray-800 font-semibold">No orders found</p>
            <p className="text-sm text-gray-400 mt-1 max-w-sm mx-auto">
              {search || statusFilter !== "All"
                ? "Try adjusting your search criteria or status filter."
                : "When customers check out on mobile or web, orders will automatically sync here live."}
            </p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalId && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle size={24} />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-[#14171F]">Delete Order #{deleteModalId}?</h3>
              <p className="text-sm text-[#8C93A3] mt-1">
                Are you sure you want to delete this order from the database? This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalId(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteOrder}
                className="flex-1 px-4 py-2.5 rounded-xl bg-rose-600 text-white font-medium hover:bg-rose-700 transition text-sm shadow-sm"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
