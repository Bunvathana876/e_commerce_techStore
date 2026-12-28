"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Eye,
  Heart,
  ShoppingBag,
  Star,
  Store,
} from "lucide-react";
import type { ApiProduct } from "@/lib/api";
import {
  getDiscountPercent,
  getEffectivePrice,
  getOriginalPrice,
  resolveProductImage,
} from "@/lib/store-catalog";
import { useShopStore } from "@/lib/store";

interface ProductCardProps {
  product: ApiProduct;
  layout?: "grid" | "list";
}

export default function ProductCard({
  product,
  layout = "grid",
}: ProductCardProps) {
  const addToCart = useShopStore((s) => s.addToCart);
  const toggleWishlist = useShopStore((s) => s.toggleWishlist);
  const openQuickView = useShopStore((s) => s.openQuickView);
  const isWishlisted = useShopStore((s) =>
    s.wishlist.some((w) => w.id === product.id)
  );

  const effectivePrice = getEffectivePrice(product);
  const originalPrice = getOriginalPrice(product);
  const discountPercent = getDiscountPercent(product);
  const rating = Number(product.rating) || 4.8;
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 12;

  if (layout === "list") {
    return (
      <article className="group bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_24px_rgba(15,23,42,0.06)] transition-[border-color,box-shadow] duration-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-5">
        <div className="relative w-full sm:w-52 h-52 rounded-xl overflow-hidden bg-slate-100 shrink-0">
          <Link href={`/product/${product.id}`} className="block w-full h-full relative">
            <Image
              src={resolveProductImage(product)}
              alt={product.name}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 100vw, 208px"
              className="object-cover motion-safe:group-hover:scale-[1.03] transition-transform duration-300 ease-[var(--ease-out)]"
            />
          </Link>
          {discountPercent > 0 && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold tabular-nums">
              -{discountPercent}%
            </span>
          )}
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            className={`absolute top-2.5 right-2.5 w-8.5 h-8.5 rounded-full flex items-center justify-center border active:scale-[0.94] transition-[background-color,color,transform] duration-150 cursor-pointer ${
              isWishlisted
                ? "bg-rose-500 border-rose-500 text-white"
                : "bg-white/95 border-slate-200/80 text-slate-700 hover:bg-white hover:text-rose-500"
            }`}
          >
            <Heart size={15} className={isWishlisted ? "fill-current" : ""} />
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {product.category?.name && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {product.category.name}
                </span>
              )}
              {product.seller?.name && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Store size={12} className="text-blue-600" />
                  {product.seller.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 ml-auto">
                <Star size={13} className="fill-amber-400 text-amber-400" />
                {rating.toFixed(1)}
              </span>
            </div>

            <Link
              href={`/product/${product.id}`}
              className="text-lg font-bold text-slate-900 hover:text-blue-600 transition-colors line-clamp-1"
            >
              {product.name}
            </Link>
            <p className="text-sm text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
              {product.description ||
                "Authentic quality guaranteed with fast tracked delivery and 30-day hassle-free returns."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 mt-4 border-t border-slate-100">
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-bold text-slate-950 tabular-nums">
                ${effectivePrice.toFixed(2)}
              </span>
              {originalPrice && (
                <span className="text-sm text-slate-400 line-through font-medium tabular-nums">
                  ${originalPrice.toFixed(2)}
                </span>
              )}
              {lowStock && (
                <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md tabular-nums">
                  {product.stock} left
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openQuickView(product)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-xs font-semibold inline-flex items-center gap-1.5 transition-[background-color,border-color,transform] duration-150 cursor-pointer"
              >
                <Eye size={15} />
                Quick view
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product, 1)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center gap-2 transition-[background-color,transform] duration-150 cursor-pointer"
              >
                <ShoppingBag size={15} />
                {outOfStock ? "Out of stock" : "Add to bag"}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group relative bg-white rounded-2xl border border-slate-200/85 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.07)] motion-safe:hover:-translate-y-0.5 transition-[border-color,box-shadow,transform] duration-200 ease-[var(--ease-out)] flex flex-col overflow-hidden">
      {/* Image Container */}
      <div className="relative aspect-square overflow-hidden bg-slate-100/80 border-b border-slate-100">
        <Link href={`/product/${product.id}`} className="block w-full h-full relative">
          <Image
            src={resolveProductImage(product)}
            alt={product.name}
            fill
            loading="lazy"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover motion-safe:group-hover:scale-[1.03] transition-transform duration-300 ease-[var(--ease-out)]"
          />
        </Link>

        {/* Top Left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 pointer-events-none">
          {outOfStock ? (
            <span className="px-2 py-0.5 rounded-md bg-slate-900/90 text-white text-[11px] font-semibold">
              Out of stock
            </span>
          ) : (
            discountPercent > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-bold tabular-nums">
                -{discountPercent}%
              </span>
            )
          )}
        </div>

        {/* Top Right Actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            className={`w-8.5 h-8.5 rounded-full border flex items-center justify-center active:scale-[0.94] transition-[background-color,color,transform] duration-150 cursor-pointer ${
              isWishlisted
                ? "bg-rose-500 border-rose-500 text-white"
                : "bg-white/95 border-slate-200/80 text-slate-700 hover:bg-white hover:text-rose-500"
            }`}
          >
            <Heart size={15} className={isWishlisted ? "fill-current" : ""} />
          </button>

          <button
            type="button"
            onClick={() => openQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="w-8.5 h-8.5 rounded-full bg-white/95 border border-slate-200/80 text-slate-700 hover:bg-white hover:text-blue-600 flex items-center justify-center opacity-100 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 transition-[opacity,transform,color] duration-150 cursor-pointer"
          >
            <Eye size={15} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
            <span className="font-medium text-slate-500 truncate">
              {product.category?.name || "Collection"}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 tabular-nums shrink-0">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              {rating.toFixed(1)}
            </span>
          </div>

          <Link
            href={`/product/${product.id}`}
            className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors duration-150 line-clamp-2 text-sm sm:text-[15px] leading-snug"
          >
            {product.name}
          </Link>

          {product.seller?.name && (
            <p className="mt-1 text-[11px] text-slate-400 flex items-center gap-1 truncate">
              <Store size={11} className="shrink-0" />
              <span className="truncate">{product.seller.name}</span>
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-slate-950 tabular-nums">
                ${effectivePrice.toFixed(2)}
              </span>
              {originalPrice && (
                <span className="text-xs text-slate-400 line-through font-medium tabular-nums">
                  ${originalPrice.toFixed(2)}
                </span>
              )}
            </div>
            {lowStock && (
              <p className="text-[11px] font-medium text-amber-700 mt-0.5 tabular-nums">
                {product.stock} left
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className="h-9.5 px-3.5 rounded-xl bg-slate-900 hover:bg-blue-600 active:scale-[0.97] disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-[background-color,transform] duration-150 cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <ShoppingBag size={14} />
            <span>{outOfStock ? "Sold out" : "Add"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
