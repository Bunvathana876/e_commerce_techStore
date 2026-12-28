"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Package,
  Printer,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
  Warehouse,
} from "lucide-react";
import {
  reportsApi,
  type ApiExecutiveReport,
  type ApiInventoryReport,
} from "@/lib/api";
import { triggerFileDownload, type ExportFormat } from "@/lib/export-download";

export default function AdminReportsPage() {
  const [days, setDays] = useState(30);
  const [executive, setExecutive] = useState<ApiExecutiveReport | null>(null);
  const [inventory, setInventory] = useState<ApiInventoryReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [execRes, invRes] = await Promise.all([
        reportsApi.getExecutive(days),
        reportsApi.getInventory(),
      ]);
      setExecutive(execRes.data);
      setInventory(invRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleExportLedger = async (ledger: "inventory" | "refunds") => {
    const key = `ledger-${ledger}`;
    setExportingKey(key);
    setError(null);
    setExportNotice(null);
    try {
      const csv = await reportsApi.downloadLedgerCsv(ledger);
      triggerFileDownload({
        content: csv,
        filename: `${ledger}-ledger.csv`,
        contentType: "text/csv; charset=utf-8",
      });
      setExportNotice(`Exported ${ledger}-ledger.csv successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to export ${ledger} CSV.`);
    } finally {
      setExportingKey(null);
    }
  };

  const handleDataExport = async (
    dataset: "executive" | "orders" | "products" | "customers",
    format: ExportFormat
  ) => {
    const key = `${dataset}-${format}`;
    setExportingKey(key);
    setError(null);
    setExportNotice(null);
    try {
      const file =
        dataset === "executive"
          ? await reportsApi.exportExecutive({ format, days })
          : dataset === "orders"
          ? await reportsApi.exportOrders({ format, days })
          : dataset === "products"
          ? await reportsApi.exportProducts({ format })
          : await reportsApi.exportCustomers({ format });
      triggerFileDownload(file);
      setExportNotice(`Downloaded ${file.filename} successfully.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Failed to export ${dataset} (${format.toUpperCase()}).`
      );
    } finally {
      setExportingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Administrative Reports & Reconciliation
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Net revenue after settled refunds, payment mix, and multi-warehouse valuation
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select
            aria-label="Report date window"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="min-h-10 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700"
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
            <option value={365}>Last 365 Days</option>
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer size={14} aria-hidden="true" />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={() => void loadReports()}
            className="inline-flex min-h-10 items-center gap-1.5 px-3.5 py-2 bg-[#5B4FE9] hover:bg-[#4E43DC] text-white rounded-[11px] text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {exportNotice && (
        <div
          role="status"
          className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between print:hidden"
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            {exportNotice}
          </span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Data Export Center */}
      <section
        aria-labelledby="export-center-heading"
        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print:hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 id="export-center-heading" className="text-base font-bold text-slate-900">
              Data Export Center
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Download formula-safe CSV spreadsheets or structured JSON datasets for accounting, BI tools, and backups.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
            Window: Last {days} days
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {[
            {
              key: "executive" as const,
              title: "Executive Revenue Trend",
              desc: `Daily gross sales, refunds, and net revenue (${days}d)`,
              icon: TrendingUp,
              supportsJson: true,
            },
            {
              key: "orders" as const,
              title: "Orders & Fulfillment",
              desc: `Orders, items, discounts, and payment status (${days}d)`,
              icon: ShoppingBag,
              supportsJson: true,
            },
            {
              key: "products" as const,
              title: "Product Catalog",
              desc: "Full SKU catalog, pricing, stock levels, and ratings",
              icon: Package,
              supportsJson: true,
            },
            {
              key: "customers" as const,
              title: "Customers & Spend",
              desc: "User directory with order counts and paid spend totals",
              icon: Users,
              supportsJson: true,
            },
          ].map((item) => {
            const Icon = item.icon;
            const csvBusy = exportingKey === `${item.key}-csv`;
            const jsonBusy = exportingKey === `${item.key}-json`;
            return (
              <div
                key={item.key}
                className="flex flex-col justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-slate-50/60"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#F1F0FF] text-[#5B4FE9] flex items-center justify-center shrink-0">
                    <Icon size={17} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={exportingKey !== null}
                    onClick={() => void handleDataExport(item.key, "csv")}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#5B4FE9] hover:text-[#5B4FE9] disabled:opacity-50 transition cursor-pointer"
                  >
                    <FileSpreadsheet size={14} aria-hidden="true" />
                    {csvBusy ? "Exporting..." : "CSV"}
                  </button>
                  {item.supportsJson && (
                    <button
                      type="button"
                      disabled={exportingKey !== null}
                      onClick={() => void handleDataExport(item.key, "json")}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#5B4FE9] hover:text-[#5B4FE9] disabled:opacity-50 transition cursor-pointer"
                    >
                      <FileJson size={14} aria-hidden="true" />
                      {jsonBusy ? "Exporting..." : "JSON"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <div className="flex flex-col justify-between gap-3 p-4 rounded-xl border border-slate-200/80 bg-slate-50/60">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Warehouse size={17} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">Accounting Ledgers</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Double-entry inventory movements and refund journal entries
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={exportingKey !== null}
                onClick={() => void handleExportLedger("inventory")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#5B4FE9] hover:text-[#5B4FE9] disabled:opacity-50 transition cursor-pointer"
              >
                <Download size={14} aria-hidden="true" />
                {exportingKey === "ledger-inventory" ? "Exporting..." : "Inventory"}
              </button>
              <button
                type="button"
                disabled={exportingKey !== null}
                onClick={() => void handleExportLedger("refunds")}
                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-[#5B4FE9] hover:text-[#5B4FE9] disabled:opacity-50 transition cursor-pointer"
              >
                <Download size={14} aria-hidden="true" />
                {exportingKey === "ledger-refunds" ? "Exporting..." : "Refunds"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void loadReports()}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !executive ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
          Computing financial & inventory metrics...
        </div>
      ) : executive && inventory ? (
        <>
          {/* Financial Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">
                Gross Paid Revenue ({executive.days}d)
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                ${Number(executive.gross_paid_revenue).toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {executive.paid_orders_count} paid of {executive.total_orders} orders
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">Settled Refunds</p>
              <p className="text-2xl font-bold text-rose-700 mt-1">
                -${Number(executive.settled_refunds_total).toFixed(2)}
              </p>
              <p className="text-xs text-amber-700 mt-1">
                Pending liability: ${Number(executive.pending_refund_liability).toFixed(2)}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">Net Revenue</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">
                ${Number(executive.net_revenue).toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                AOV: ${Number(executive.average_order_value).toFixed(2)}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-medium text-slate-500">Inventory Valuation</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                ${Number(inventory.total_retail_valuation).toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {inventory.total_on_hand_units} units across {inventory.total_warehouses} warehouses
              </p>
            </div>
          </div>

          {/* Payment Method Mix + Inventory Ledger Check */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp size={18} className="text-[#5B4FE9]" />
                <h2 className="font-bold text-slate-900">Payment Method Breakdown</h2>
              </div>
              {executive.payment_method_breakdown.length === 0 ? (
                <p className="text-sm text-slate-500">No orders in selected period.</p>
              ) : (
                <div className="space-y-2.5">
                  {executive.payment_method_breakdown.map((pm) => (
                    <div
                      key={pm.payment_method}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-sm"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {pm.payment_method}
                        </span>
                        <span className="text-xs text-slate-500 block">
                          {pm.orders_count} order{pm.orders_count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <span className="font-bold text-slate-900">
                        ${Number(pm.gross_amount).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Warehouse size={18} className="text-[#5B4FE9]" />
                  <h2 className="font-bold text-slate-900">
                    Inventory Integrity & Procurement
                  </h2>
                </div>
                {inventory.ledger_balanced ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                    <CheckCircle2 size={14} />
                    Ledger Balanced
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-rose-700">Ledger Mismatch</span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <p className="text-xs text-slate-500">Committed PO Spend</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    ${Number(inventory.total_po_cost_committed).toFixed(2)}
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <p className="text-xs text-slate-500">Open POs / In-Transit Transfers</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {inventory.open_purchase_orders_count} POs /{" "}
                    {inventory.in_transit_transfers_count} Transfers
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl col-span-2">
                  <p className="text-xs text-slate-500">Double-Entry Quantity Totals</p>
                  <p className="font-bold text-slate-900 mt-0.5">
                    Total Debits: {inventory.ledger_total_debits} units | Total Credits:{" "}
                    {inventory.ledger_total_credits} units
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Warehouse Valuation Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-bold text-slate-900">Warehouse Valuation Breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Warehouse</th>
                    <th className="px-5 py-3.5 text-right">SKUs</th>
                    <th className="px-5 py-3.5 text-right">On-Hand Units</th>
                    <th className="px-5 py-3.5 text-right">Low Stock SKUs</th>
                    <th className="px-5 py-3.5 text-right">Out of Stock</th>
                    <th className="px-5 py-3.5 text-right">Retail Valuation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F1F5]">
                  {inventory.warehouses.map((w) => (
                    <tr key={w.warehouse_id}>
                      <td className="px-5 py-3.5">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          {w.warehouse_code}
                        </span>{" "}
                        {w.warehouse_name}
                      </td>
                      <td className="px-5 py-3.5 text-right">{w.sku_count}</td>
                      <td className="px-5 py-3.5 text-right font-semibold">{w.total_units}</td>
                      <td className="px-5 py-3.5 text-right text-amber-700">{w.low_stock_skus}</td>
                      <td className="px-5 py-3.5 text-right text-rose-700">
                        {w.out_of_stock_skus}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                        ${Number(w.retail_valuation).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Daily Trend */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="font-bold text-slate-900">Daily Revenue vs Refunds Trend</h2>
            </div>
            {executive.daily_trend.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No order activity in selected date range.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3 text-right">Orders</th>
                      <th className="px-5 py-3 text-right">Gross Paid Revenue</th>
                      <th className="px-5 py-3 text-right">Settled Refunds</th>
                      <th className="px-5 py-3 text-right">Net Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F1F5]">
                    {executive.daily_trend.map((pt) => (
                      <tr key={pt.date}>
                        <td className="px-5 py-3 font-mono text-xs text-slate-800">{pt.date}</td>
                        <td className="px-5 py-3 text-right">{pt.orders_count}</td>
                        <td className="px-5 py-3 text-right font-medium">
                          ${Number(pt.gross_revenue).toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-right text-rose-700">
                          -${Number(pt.refunds_total).toFixed(2)}
                        </td>
                        <td className="px-5 py-3 text-right font-bold text-emerald-700">
                          ${Number(pt.net_revenue).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
