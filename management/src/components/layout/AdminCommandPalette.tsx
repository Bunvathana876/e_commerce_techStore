"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Download,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { productsApi, reportsApi, type ApiProduct } from "@/lib/api";
import {
  filterAdminCommands,
  parseOrderIdFromQuery,
  type AdminCommandItem,
} from "@/lib/admin-commands";
import { triggerFileDownload } from "@/lib/export-download";

interface AdminCommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteEntry {
  key: string;
  section: string;
  label: string;
  description: string;
  kind: "command" | "order" | "product";
  href?: string;
  exportAction?: AdminCommandItem["exportAction"];
}

export default function AdminCommandPalette({
  open,
  onClose,
}: AdminCommandPaletteProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [productMatches, setProductMatches] = useState<ApiProduct[]>([]);
  const [searchingProducts, setSearchingProducts] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      setQuery("");
      setActiveIndex(0);
      setProductMatches([]);
      setErrorMessage(null);
      setBusyMessage(null);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Safari fallback for closedby="any" (pointerdown + pointerup outside bounding rect)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener("close", handleClose);
      };
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [open, onClose]);

  // Debounced live product search
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2 || parseOrderIdFromQuery(trimmed) !== null) {
      setProductMatches([]);
      setSearchingProducts(false);
      return;
    }

    let cancelled = false;
    setSearchingProducts(true);
    const timer = setTimeout(async () => {
      try {
        const res = await productsApi.list({ search: trimmed, limit: 5, page: 1 });
        if (!cancelled && res.success && res.data?.items) {
          setProductMatches(res.data.items);
        }
      } catch {
        if (!cancelled) setProductMatches([]);
      } finally {
        if (!cancelled) setSearchingProducts(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const list: PaletteEntry[] = [];
    const orderId = parseOrderIdFromQuery(query);
    if (orderId !== null) {
      list.push({
        key: `order-${orderId}`,
        section: "Direct Lookup",
        label: `Open Order #ORD-${orderId}`,
        description: "Jump straight to order details, payment status, and tracking",
        kind: "order",
        href: `/admin/orders/${orderId}`,
      });
    }

    for (const product of productMatches) {
      list.push({
        key: `product-${product.id}`,
        section: "Products",
        label: product.name,
        description: `$${Number(product.price).toFixed(2)} · Stock: ${product.stock}`,
        kind: "product",
        href: `/admin/products/${product.id}`,
      });
    }

    for (const cmd of filterAdminCommands(query)) {
      list.push({
        key: cmd.id,
        section: cmd.section,
        label: cmd.label,
        description: cmd.description,
        kind: "command",
        href: cmd.href,
        exportAction: cmd.exportAction,
      });
    }

    return list;
  }, [query, productMatches]);

  useEffect(() => {
    setActiveIndex(0);
  }, [entries.length, query]);

  const executeEntry = async (entry: PaletteEntry) => {
    setErrorMessage(null);
    if (entry.href) {
      onClose();
      router.push(entry.href);
      return;
    }
    if (entry.exportAction) {
      setBusyMessage(`Preparing ${entry.label}...`);
      try {
        const file =
          entry.exportAction === "orders"
            ? await reportsApi.exportOrders({ format: "csv" })
            : entry.exportAction === "products"
            ? await reportsApi.exportProducts({ format: "csv" })
            : entry.exportAction === "customers"
            ? await reportsApi.exportCustomers({ format: "csv" })
            : await reportsApi.exportExecutive({ format: "csv", days: 30 });
        triggerFileDownload(file);
        onClose();
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : "Export failed.");
      } finally {
        setBusyMessage(null);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        entries.length ? (prev - 1 + entries.length) % entries.length : 0
      );
    } else if (e.key === "Enter" && entries[activeIndex]) {
      e.preventDefault();
      void executeEntry(entries[activeIndex]);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="admin-command-palette-title"
      className="m-auto w-[min(640px,calc(100vw-2rem))] rounded-2xl border border-[#E6E8EF] bg-white p-0 shadow-[0_24px_70px_-16px_rgba(16,24,40,0.28)] overflow-hidden"
    >
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#ECEDF2]">
        <Search size={18} className="text-[#5B4FE9] shrink-0" aria-hidden="true" />
        <h1 id="admin-command-palette-title" className="sr-only">
          Admin Quick Command Palette
        </h1>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search pages, export CSVs, products, or enter #ORD-12..."
          aria-label="Search commands, pages, products, or order numbers"
          className="flex-1 bg-transparent text-sm text-[#14171F] placeholder:text-[#9CA3AF] focus:outline-none"
        />
        {searchingProducts && (
          <Loader2 size={15} className="animate-spin text-[#5B4FE9] shrink-0" aria-hidden="true" />
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close command palette"
          className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F6F7FA] hover:text-[#14171F] transition cursor-pointer"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {(busyMessage || errorMessage) && (
        <div
          role={errorMessage ? "alert" : "status"}
          className={`px-4 py-2.5 text-xs font-medium border-b ${
            errorMessage
              ? "bg-rose-50 text-rose-700 border-rose-100"
              : "bg-[#F1F0FF] text-[#4E43DC] border-[#E4E2FF]"
          }`}
        >
          {errorMessage || busyMessage}
        </div>
      )}

      <div className="max-h-[min(420px,65vh)] overflow-y-auto p-2 zentra-scroll">
        {entries.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#8C93A3]">
            No matching pages, exports, or products for &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <ul role="listbox" aria-label="Command palette results" className="space-y-1">
            {entries.map((entry, idx) => {
              const isSelected = idx === activeIndex;
              const showSectionHeader =
                idx === 0 || entries[idx - 1].section !== entry.section;

              return (
                <li key={entry.key} role="option" aria-selected={isSelected}>
                  {showSectionHeader && (
                    <div className="px-3 pt-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-[#8C93A3]">
                      {entry.section}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => void executeEntry(entry)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                      isSelected
                        ? "bg-[#F1F0FF] text-[#14171F]"
                        : "hover:bg-[#F6F7FA] text-[#374151]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-[#5B4FE9] text-white"
                            : "bg-[#F3F4F8] text-[#525866]"
                        }`}
                      >
                        {entry.kind === "order" ? (
                          <ShoppingBag size={15} aria-hidden="true" />
                        ) : entry.kind === "product" ? (
                          <Package size={15} aria-hidden="true" />
                        ) : entry.exportAction ? (
                          <Download size={15} aria-hidden="true" />
                        ) : (
                          <Sparkles size={15} aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{entry.label}</p>
                        <p className="text-xs text-[#6B7280] truncate">{entry.description}</p>
                      </div>
                    </div>
                    <ArrowRight
                      size={14}
                      aria-hidden="true"
                      className={`shrink-0 ${
                        isSelected ? "text-[#5B4FE9]" : "text-[#C5C9D6]"
                      }`}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between px-4 py-2.5 bg-[#F8F9FB] border-t border-[#ECEDF2] text-[11px] text-[#8C93A3]">
        <span className="flex items-center gap-3">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>Esc Close</span>
        </span>
        <span className="font-semibold text-[#525866]">Blue Panda Admin</span>
      </div>
    </dialog>
  );
}
