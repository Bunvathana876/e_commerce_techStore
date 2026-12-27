"use client";

import Link from "next/link";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  Package,
  RefreshCw,
  Store,
  Download,
  Upload,
  X,
} from "lucide-react";
import { productsApi, categoriesApi, reportsApi, ApiProduct, ApiCategory } from "@/lib/api";
import ProductCsvImportDialog from "@/components/products/ProductCsvImportDialog";
import { triggerFileDownload } from "@/lib/export-download";
import { API_BASE_URL } from "@/lib/config";

const statusFilters = [
  { label: "All", value: "" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Low Stock", value: "low_stock" },
  { label: "Out of Stock", value: "out_of_stock" },
];

export default function ProductsPage() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [productTotal, setProductTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const requestId = useRef(0);

  const loadData = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setLoadError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        productsApi.list({
          page,
          limit: 20,
          search: search.trim() || undefined,
          category_id: selectedCategory === "All" ? undefined : Number(selectedCategory),
          status: statusFilter || undefined,
        }),
        categoriesApi.list(),
      ]);
      if (currentRequest !== requestId.current) return;
      if (!prodRes.success || !catRes.success || !prodRes.data?.items || !catRes.data) {
        throw new Error("The product list could not be loaded.");
      }
      setProducts(prodRes.data.items);
      setProductTotal(prodRes.data.total);
      setTotalPages(prodRes.data.total_pages);
      setCategories(catRes.data);
    } catch (err) {
      if (currentRequest !== requestId.current) return;
      setProducts([]);
      setProductTotal(0);
      setLoadError(err instanceof Error ? err.message : "The product list could not be loaded.");
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [page, search, selectedCategory, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleSelectProduct = (productId: number) => {
    setSelectedIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleBulkAction = async (payload: { is_active?: boolean; stock_delta?: number }, label: string) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    setExportFeedback(null);
    try {
      const res = await productsApi.bulkUpdate({
        product_ids: selectedIds,
        ...payload,
      });
      const updated = res.data?.updated_count ?? 0;
      const failed = res.data?.failed?.length ?? 0;
      setSelectedIds([]);
      await loadData();
      setExportFeedback(
        failed > 0
          ? `${label}: updated ${updated} product(s), ${failed} skipped.`
          : `${label}: updated ${updated} product(s).`
      );
    } catch (err) {
      setExportFeedback(err instanceof Error ? err.message : "Bulk update failed.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportProducts = async () => {
    setExporting(true);
    setExportFeedback(null);
    try {
      const file = await reportsApi.exportProducts({
        format: "csv",
        category_id: selectedCategory === "All" ? undefined : Number(selectedCategory),
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      });
      triggerFileDownload(file);
      setExportFeedback(`Exported ${file.filename}`);
    } catch (err) {
      setExportFeedback(err instanceof Error ? err.message : "Failed to export products.");
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    setDeletingId(id);
    try {
      await productsApi.delete(id);
      if (products.length === 1 && page > 1) setPage(page - 1);
      else await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to delete product");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14171F]">Products</h1>
          <p className="text-sm text-[#8C93A3] mt-1">
            {loading ? "Loading products…" : loadError ? "Products unavailable" : `${productTotal} matching products`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition cursor-pointer"
          >
            <Upload size={15} aria-hidden="true" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => void handleExportProducts()}
            disabled={exporting}
            className="inline-flex min-h-11 items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50 transition disabled:opacity-50 cursor-pointer"
          >
            <Download size={15} aria-hidden="true" />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            aria-label="Refresh products"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 transition cursor-pointer"
            title="Refresh"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <Link
            href="/admin/products/create"
            className="inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 bg-[#5B4FE9] text-white text-sm font-semibold rounded-xl hover:bg-[#4E43DC] transition-all shadow-sm hover:shadow-md"
          >
            <Plus size={18} />
            Add Product
          </Link>
        </div>
      </div>

      {exportFeedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 flex items-center justify-between"
        >
          <span>{exportFeedback}</span>
          <button
            type="button"
            onClick={() => setExportFeedback(null)}
            className="font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search + Status Filters */}
      <div className="bg-white rounded-[20px] border border-[#ECEDF2] shadow-[0_1px_3px_rgba(16,24,40,0.02)] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <form className="relative md:col-span-2" onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput); }}>
            <label htmlFor="product-search" className="sr-only">Search products by name</label>
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <input
              id="product-search"
              type="text"
              placeholder="Search products..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="min-h-11 w-full pl-11 pr-24 text-sm bg-[#F6F7FA] border border-[#E6E8EF] focus:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-[#635BFF]/25 focus:border-[#5B4FE9] transition"
            />
            <button type="submit" className="absolute right-1 top-1 min-h-9 rounded-lg bg-[#5B4FE9] px-3 text-xs font-semibold text-white hover:bg-[#4E43DC]">Search</button>
          </form>

          <div>
            <label htmlFor="product-category" className="sr-only">Filter by category</label>
            <select
              id="product-category"
              value={selectedCategory}
              onChange={(e) => { setPage(1); setSelectedCategory(e.target.value); }}
              className="min-h-11 w-full px-3.5 text-sm bg-[#F6F7FA] border border-[#E6E8EF] focus:bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-[#635BFF]/25 focus:border-[#5B4FE9] transition"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id.toString()}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {statusFilters.map((status) => (
            <button
              key={status.value}
              type="button"
              onClick={() => { setPage(1); setStatusFilter(status.value); }}
              aria-pressed={statusFilter === status.value}
              className={`min-h-11 px-3.5 text-xs font-medium rounded-lg transition-all ${
                statusFilter === status.value
                  ? "bg-[#5B4FE9] text-white shadow-sm"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100"
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div
          role="region"
          aria-label="Bulk product actions"
          className="bg-[#14171F] text-white rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-[#5B4FE9] text-xs font-bold tabular-nums">
              {selectedIds.length}
            </span>
            <span>product{selectedIds.length === 1 ? "" : "s"} selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkAction({ is_active: true }, "Activated")}
              className="min-h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              Activate
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkAction({ is_active: false }, "Deactivated")}
              className="min-h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              Deactivate
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => void handleBulkAction({ stock_delta: 10 }, "Restocked +10")}
              className="min-h-9 px-3 rounded-lg bg-[#5B4FE9] hover:bg-[#4E43DC] text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
            >
              +10 Stock
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              aria-label="Clear selected products"
              className="min-h-9 px-2.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-[20px] border border-[#ECEDF2] shadow-[0_1px_3px_rgba(16,24,40,0.02)] overflow-hidden">
        {loading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-3 border-[#5B4FE9] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#8C93A3]">Loading products from backend...</p>
          </div>
        ) : loadError ? (
          <div role="alert" className="px-6 py-12 text-center">
            <p className="font-semibold text-[#14171F]">Could not load products</p>
            <p className="mt-2 text-sm text-[#525866]">{loadError}</p>
            <button type="button" onClick={loadData} className="mt-4 min-h-11 rounded-lg border border-[#E2E5EC] px-4 text-sm font-semibold text-[#5B4FE9] hover:bg-[#F1F0FF]">Retry loading</button>
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-label="Products data table" className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[#8C93A3] bg-[#F8F9FB]">
                  <th scope="col" className="pl-5 pr-2 py-4 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all visible products"
                      checked={
                        products.length > 0 &&
                        products.every((p) => selectedIds.includes(p.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(products.map((p) => p.id));
                        } else {
                          setSelectedIds([]);
                        }
                      }}
                      className="w-4 h-4 rounded border-gray-300 text-[#5B4FE9] focus:ring-[#5B4FE9] cursor-pointer"
                    />
                  </th>
                  <th scope="col" className="font-medium px-6 py-4">Product</th>
                  <th scope="col" className="font-medium px-6 py-4">Category</th>
                  <th scope="col" className="font-medium px-6 py-4">Seller / Store</th>
                  <th scope="col" className="font-medium px-6 py-4">Price</th>
                  <th scope="col" className="font-medium px-6 py-4">Stock</th>
                  <th scope="col" className="font-medium px-6 py-4">Rating</th>
                  <th scope="col" className="font-medium px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F1F5]">
                {products.map((product) => {
                  const isRowSelected = selectedIds.includes(product.id);
                  const price = typeof product.price === "number" ? product.price : parseFloat(product.price || "0");
                  const rating = typeof product.rating === "number" ? product.rating : parseFloat(product.rating || "0");

                  return (
                    <tr
                      key={product.id}
                      className={`transition-colors group ${
                        isRowSelected ? "bg-[#F7F6FF]" : "hover:bg-gray-50/60"
                      }`}
                    >
                      <td className="pl-5 pr-2 py-4">
                        <input
                          type="checkbox"
                          aria-label={`Select ${product.name}`}
                          checked={isRowSelected}
                          onChange={() => toggleSelectProduct(product.id)}
                          className="w-4 h-4 rounded border-gray-300 text-[#5B4FE9] focus:ring-[#5B4FE9] cursor-pointer"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 flex items-center justify-center">
                            <Package size={20} className="text-gray-400" aria-hidden="true" />
                            {product.image_url ? (
                              <img
                                src={product.image_url.startsWith("/") ? new URL(product.image_url, API_BASE_URL).href : product.image_url}
                                alt={product.name}
                                className="absolute inset-0 w-full h-full object-cover"
                                onLoad={(e) => { e.currentTarget.style.display = ""; }}
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#14171F] truncate max-w-50">
                              {product.name}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">#{product.id} · {product.is_active ? "Active" : "Inactive"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {product.category?.name || `Category #${product.category_id}`}
                      </td>
                      <td className="px-6 py-4">
                        {product.seller ? (
                          <Link
                            href={`/admin/sellers/${product.seller.id}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F1F0FF] text-blue-700 text-xs font-medium hover:bg-[#E5E2FF] transition"
                          >
                            <Store size={12} className="text-[#5B4FE9]" />
                            <span>{product.seller.name}</span>
                          </Link>
                        ) : (
                          <span className="text-xs text-gray-400">Direct Store</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#14171F]">
                        ${price.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`font-medium ${
                            product.stock === 0
                              ? "text-red-600"
                              : product.stock < 15
                              ? "text-amber-600"
                              : "text-gray-700"
                          }`}
                        >
                          {product.stock} units
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                          ★ {rating.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-500 hover:text-[#5B4FE9] hover:bg-[#F1F0FF] transition-all"
                            title="View Product"
                            aria-label={`View ${product.name}`}
                          >
                            <Eye size={16} />
                          </Link>
                          <Link
                            href={`/admin/products/${product.id}?edit=true`}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-500 hover:text-[#5B4FE9] hover:bg-[#F1F0FF] transition-all"
                            title="Edit Product"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Edit size={16} />
                          </Link>
                          <button
                            onClick={() => handleDelete(product.id, product.name)}
                            disabled={deletingId === product.id}
                            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all disabled:opacity-40"
                            title="Delete"
                            aria-label={`Delete ${product.name}`}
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
        {!loading && !loadError && products.length === 0 && (
          <div className="py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-4">
              <Package className="text-gray-300" size={32} />
            </div>
            <p className="text-gray-600 font-medium">No products found</p>
            <p className="text-sm text-gray-400 mt-1">
              {search || selectedCategory !== "All" || statusFilter
                ? "Try changing your search or filters."
                : "Add a product to get started."}
            </p>
          </div>
        )}

        {/* Pagination */}
        {!loading && !loadError && products.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#ECEDF2]">
            <p className="text-sm text-[#8C93A3]">
              Showing <span className="font-medium">{(page - 1) * 20 + 1}–{Math.min(page * 20, productTotal)}</span> of{" "}
              <span className="font-medium">{productTotal}</span> matching products
            </p>
            {totalPages > 1 && (
              <nav aria-label="Product pages" className="flex items-center gap-3 text-sm">
                <button type="button" onClick={() => setPage((current) => current - 1)} disabled={page === 1} className="min-h-11 rounded-lg border border-[#E2E5EC] px-3 text-[#525866] disabled:opacity-40">Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button type="button" onClick={() => setPage((current) => current + 1)} disabled={page === totalPages} className="min-h-11 rounded-lg border border-[#E2E5EC] px-3 text-[#525866] disabled:opacity-40">Next</button>
              </nav>
            )}
          </div>
        )}
      </div>

      <ProductCsvImportDialog
        open={importOpen}
        categories={categories}
        onClose={() => setImportOpen(false)}
        onImported={(count) => {
          setExportFeedback(`Imported ${count} product${count === 1 ? "" : "s"} from CSV.`);
          void loadData();
        }}
      />
    </div>
  );
}
