"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  GitCompareArrows,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { canOptimizeHeroImage } from "@/lib/hero-images";
import {
  getCompareHighlights,
  MAX_COMPARE_PRODUCTS,
} from "@/lib/product-compare";
import {
  applyProductImageFallback,
  getDiscountPercent,
  getEffectivePrice,
  getOriginalPrice,
  resolveProductImage,
} from "@/lib/store-catalog";
import { useShopStore } from "@/lib/store";

export default function CompareTrayAndDialog() {
  const compareList = useShopStore((s) => s.compareList);
  const isCompareOpen = useShopStore((s) => s.isCompareOpen);
  const openCompare = useShopStore((s) => s.openCompare);
  const closeCompare = useShopStore((s) => s.closeCompare);
  const removeFromCompare = useShopStore((s) => s.removeFromCompare);
  const clearCompare = useShopStore((s) => s.clearCompare);
  const addToCart = useShopStore((s) => s.addToCart);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const highlights = useMemo(
    () => getCompareHighlights(compareList),
    [compareList]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isCompareOpen && compareList.length > 0) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isCompareOpen, compareList.length]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isCompareOpen) return;

    const handleClose = () => closeCompare();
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
  }, [isCompareOpen, closeCompare]);

  if (compareList.length === 0) return null;

  return (
    <>
      {/* Floating Compare Bar */}
      <div
        role="region"
        aria-label="Product comparison tray"
        className="fixed bottom-4 left-1/2 z-40 w-[min(760px,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border border-slate-700/80 bg-slate-900/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md print:hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <GitCompareArrows size={18} aria-hidden="true" />
            </span>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {compareList.map((product) => {
                const img = resolveProductImage(product);
                return (
                  <div
                    key={product.id}
                    className="flex items-center gap-2 rounded-xl bg-white/10 pl-1.5 pr-2 py-1 shrink-0"
                  >
                    <Image
                      src={img}
                      alt=""
                      width={28}
                      height={28}
                      unoptimized={!canOptimizeHeroImage(img)}
                      onError={applyProductImageFallback}
                      className="h-7 w-7 rounded-lg bg-white object-contain p-0.5"
                    />
                    <span className="max-w-24 truncate text-xs font-medium text-slate-100">
                      {product.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(product.id)}
                      aria-label={`Remove ${product.name} from compare`}
                      className="rounded-md p-0.5 text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={clearCompare}
              className="min-h-10 rounded-xl px-3 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={openCompare}
              className="bp-press inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 transition cursor-pointer"
            >
              Compare ({compareList.length}/{MAX_COMPARE_PRODUCTS})
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Native Top-Layer Comparison Modal */}
      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="compare-dialog-heading"
        className="m-auto w-[min(1040px,calc(100vw-2rem))] max-h-[88vh] rounded-3xl border border-slate-200 bg-white p-0 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <GitCompareArrows size={20} aria-hidden="true" />
            </span>
            <div>
              <h1
                id="compare-dialog-heading"
                className="text-lg font-bold text-slate-900"
              >
                Compare Tech Products ({compareList.length}/{MAX_COMPARE_PRODUCTS})
              </h1>
              <p className="text-xs text-slate-500">
                Side-by-side price, savings, rating, availability, and specifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              <Trash2 size={14} aria-hidden="true" />
              Clear all
            </button>
            <button
              type="button"
              onClick={closeCompare}
              aria-label="Close comparison dialog"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Side-by-side product comparison table"
          className="max-h-[calc(88vh-82px)] overflow-auto p-6"
        >
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-10 w-40 border-b border-slate-200 bg-white pb-4 pr-4 align-bottom text-xs font-bold uppercase tracking-wider text-slate-400"
                >
                  Specification
                </th>
                {compareList.map((product) => {
                  const img = resolveProductImage(product);
                  return (
                    <th
                      key={product.id}
                      scope="col"
                      className="min-w-[200px] border-b border-slate-200 bg-white px-4 pb-4 align-top font-normal"
                    >
                      <div className="relative rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
                        <button
                          type="button"
                          onClick={() => removeFromCompare(product.id)}
                          aria-label={`Remove ${product.name} from comparison`}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-400 shadow-2xs hover:text-rose-600 cursor-pointer"
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                        <Link
                          href={`/product/${product.id}`}
                          onClick={closeCompare}
                          className="block"
                        >
                          <Image
                            src={img}
                            alt={product.name}
                            width={160}
                            height={160}
                            unoptimized={!canOptimizeHeroImage(img)}
                            onError={applyProductImageFallback}
                            className="mx-auto h-28 w-28 object-contain p-2"
                          />
                          <p className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 hover:text-blue-600">
                            {product.name}
                          </p>
                        </Link>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-white py-3.5 pr-4 text-xs font-semibold text-slate-500"
                >
                  Price
                </th>
                {compareList.map((product) => {
                  const effective = getEffectivePrice(product);
                  const original = getOriginalPrice(product);
                  const discount = getDiscountPercent(product);
                  const isLowest = highlights.lowestPriceId === product.id;
                  const isBestDiscount = highlights.bestDiscountId === product.id;
                  return (
                    <td key={product.id} className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="bp-price text-lg font-bold text-blue-600">
                          ${effective.toFixed(2)}
                        </span>
                        {original && (
                          <span className="bp-price text-xs text-slate-400 line-through">
                            ${original.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {isLowest && (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Lowest Price
                          </span>
                        )}
                        {discount > 0 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isBestDiscount
                                ? "bg-rose-50 border border-rose-200 text-rose-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            Save {discount}%
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>

              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-white py-3.5 pr-4 text-xs font-semibold text-slate-500"
                >
                  Customer Rating
                </th>
                {compareList.map((product) => {
                  const rating = Number(product.rating) || 0;
                  const isTopRated = highlights.highestRatedId === product.id;
                  return (
                    <td key={product.id} className="px-4 py-3.5 align-top">
                      {rating > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                            <Star
                              size={14}
                              aria-hidden="true"
                              className="fill-amber-400 text-amber-400"
                            />
                            {rating.toFixed(1)} / 5
                          </span>
                          {isTopRated && (
                            <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                              Top Rated
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No ratings yet</span>
                      )}
                    </td>
                  );
                })}
              </tr>

              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-white py-3.5 pr-4 text-xs font-semibold text-slate-500"
                >
                  Availability
                </th>
                {compareList.map((product) => (
                  <td key={product.id} className="px-4 py-3.5 align-top">
                    {product.stock <= 0 ? (
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
                        Out of stock
                      </span>
                    ) : product.stock <= 10 ? (
                      <span className="inline-flex rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                        Only {product.stock} left
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        In stock ({product.stock})
                      </span>
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-white py-3.5 pr-4 text-xs font-semibold text-slate-500"
                >
                  Category & Seller
                </th>
                {compareList.map((product) => (
                  <td key={product.id} className="px-4 py-3.5 align-top text-xs text-slate-700">
                    <p className="font-semibold text-slate-900">
                      {product.category?.name || "General Tech"}
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      {product.seller?.name || "Blue Panda Store"}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-white py-3.5 pr-4 text-xs font-semibold text-slate-500"
                >
                  Overview
                </th>
                {compareList.map((product) => (
                  <td
                    key={product.id}
                    className="px-4 py-3.5 align-top text-xs leading-relaxed text-slate-600"
                  >
                    <p className="line-clamp-4">
                      {product.description || "No additional specifications provided."}
                    </p>
                  </td>
                ))}
              </tr>

              <tr>
                <th
                  scope="row"
                  className="sticky left-0 bg-white pt-4 pr-4 text-xs font-semibold text-slate-500"
                >
                  Actions
                </th>
                {compareList.map((product) => (
                  <td key={product.id} className="px-4 pt-4 align-top">
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => {
                          void addToCart(product, 1, undefined, true);
                          closeCompare();
                        }}
                        className="bp-press inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 disabled:bg-slate-100 disabled:text-slate-400 transition cursor-pointer"
                      >
                        <ShoppingBag size={14} aria-hidden="true" />
                        {product.stock <= 0 ? "Sold out" : "Add to bag"}
                      </button>
                      <Link
                        href={`/product/${product.id}`}
                        onClick={closeCompare}
                        className="inline-flex min-h-9 w-full items-center justify-center rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        View details
                      </Link>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </dialog>
    </>
  );
}
