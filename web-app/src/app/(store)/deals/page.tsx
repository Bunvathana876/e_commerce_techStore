"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Tag } from "lucide-react";
import type { ApiCoupon, ApiProduct } from "@/lib/api";
import {
  fetchStoreCoupons,
  fetchStoreProducts,
  getDiscountPercent,
  SHOWCASE_COUPONS,
  SHOWCASE_PRODUCTS,
} from "@/lib/store-catalog";
import { useShopStore } from "@/lib/store";
import ProductCard from "@/components/store/ProductCard";

export default function DealsPage() {
  const pushToast = useShopStore((s) => s.pushToast);

  const [products, setProducts] = useState<ApiProduct[]>(SHOWCASE_PRODUCTS);
  const [coupons, setCoupons] = useState<ApiCoupon[]>(SHOWCASE_COUPONS);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetchStoreProducts().then(({ products: list }) => setProducts(list));
    fetchStoreCoupons().then(setCoupons);
  }, []);

  const discountedProducts = useMemo(() => {
    const onSale = products
      .filter((p) => getDiscountPercent(p) > 0)
      .sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
    return onSale.length > 0 ? onSale : products;
  }, [products]);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    pushToast({
      title: `Promo Code ${code} Copied`,
      description: "Paste it inside your Shopping Bag or at Checkout!",
      tone: "success",
    });
    window.setTimeout(() => setCopied(null), 2200);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Banner */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 text-white p-7 sm:p-11">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.08] border border-white/12 text-xs font-semibold text-slate-200">
          <Tag size={14} className="text-blue-400" /> Deals & promo codes
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-3 leading-tight max-w-3xl">
          Apply Promo Vouchers on Current Markdowns.
        </h1>
        <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
          Browse discounted catalog listings and copy active store vouchers to
          apply in your bag or at checkout.
        </p>
      </div>

      {/* Vouchers */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
          <Tag size={19} className="text-blue-600" />
          Active Promo Codes
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/85 hover:border-slate-300 transition-colors flex flex-col justify-between gap-4"
            >
              <div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200/70 text-blue-700 text-xs font-extrabold tabular-nums">
                  {c.discount_type === "percent"
                    ? `${Number(c.discount_value)}% OFF`
                    : `$${Number(c.discount_value)} OFF`}
                </span>
                <p className="text-sm font-bold text-slate-900 mt-3">
                  {c.description || "Storewide discount voucher"}
                </p>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {Number(c.min_order_amount) > 0
                    ? `Min. order $${Number(c.min_order_amount).toFixed(0)}`
                    : "Valid on all orders"}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <code className="text-xs font-bold bg-slate-100 text-slate-900 px-2.5 py-1 rounded-lg tracking-wide">
                  {c.code}
                </code>
                <button
                  type="button"
                  onClick={() => copyCode(c.code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 active:scale-[0.97] transition-[background-color,transform] duration-150 cursor-pointer ${
                    copied === c.code
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-900 hover:bg-blue-600 text-white"
                  }`}
                >
                  {copied === c.code ? (
                    <>
                      <Check size={13} /> Copied
                    </>
                  ) : (
                    <>
                      <Copy size={13} /> Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Discounted Products */}
      <section className="space-y-5">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
          Current Markdowns ({discountedProducts.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {discountedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
