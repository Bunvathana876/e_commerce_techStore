"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pause,
  Play,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Star,
  Store,
  Tag,
  Truck,
} from "lucide-react";
import type {
  ApiCategory,
  ApiCoupon,
  ApiProduct,
  ApiSeller,
} from "@/lib/api";
import {
  fetchStoreCategories,
  fetchStoreCoupons,
  fetchStoreProducts,
  fetchStoreSellers,
  getCategoryVisualMeta,
  getDiscountPercent,
  getEffectivePrice,
  SHOWCASE_CATEGORIES,
  SHOWCASE_COUPONS,
  SHOWCASE_PRODUCTS,
  SHOWCASE_SELLERS,
} from "@/lib/store-catalog";
import { useShopStore } from "@/lib/store";
import ProductCard from "@/components/store/ProductCard";

const HERO_SLIDES = [
  {
    badge: "New-season edit",
    title: "Good finds, from stores you can trust.",
    subtitle:
      "Discover standout sneakers, everyday tech, and modern essentials in one calm, easy-to-shop marketplace.",
    ctaLabel: "Explore new arrivals",
    ctaHref: "/shop",
    secondaryLabel: "Claim 10% voucher",
    secondaryHref: "#vouchers",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=85",
    spotName: "Nike Air Max 270",
    spotPrice: "$134.99",
    spotOldPrice: "$159.99",
    spotId: 1,
  },
  {
    badge: "Audio & smart gear",
    title: "Better sound for work, travel, and everything between.",
    subtitle:
      "Compare headphones, watches, and everyday tech from listed partner sellers—without the noise.",
    ctaLabel: "Shop electronics",
    ctaHref: "/shop?category=Electronics",
    secondaryLabel: "View deals",
    secondaryHref: "/deals",
    image:
      "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=1200&q=85",
    spotName: "Sony WH-1000XM5 Wireless",
    spotPrice: "$339.99",
    spotOldPrice: "$399.99",
    spotId: 2,
  },
  {
    badge: "Everyday wardrobe",
    title: "Easy layers made for the way you live.",
    subtitle:
      "Build a wardrobe around comfortable staples, clean silhouettes, and accessories that go anywhere.",
    ctaLabel: "Shop fashion",
    ctaHref: "/shop?category=Fashion",
    secondaryLabel: "Partner stores",
    secondaryHref: "/stores",
    image:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=85",
    spotName: "Heavyweight Fleece Hoodie",
    spotPrice: "$49.99",
    spotOldPrice: "$64.99",
    spotId: 7,
  },
];

const COLLECTION_TABS = [
  { id: "all", label: "Trending Now" },
  { id: "top", label: "Top Rated 4.8★+" },
  { id: "deals", label: "On Sale" },
  { id: "under100", label: "Under $100" },
];

export default function StoreHomePage() {
  const pushToast = useShopStore((s) => s.pushToast);
  const addToCart = useShopStore((s) => s.addToCart);

  const [products, setProducts] = useState<ApiProduct[]>(SHOWCASE_PRODUCTS);
  const [categories, setCategories] =
    useState<ApiCategory[]>(SHOWCASE_CATEGORIES);
  const [sellers, setSellers] = useState<ApiSeller[]>(SHOWCASE_SELLERS);
  const [coupons, setCoupons] = useState<ApiCoupon[]>(SHOWCASE_COUPONS);

  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroPointerInside, setHeroPointerInside] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [copiedVoucher, setCopiedVoucher] = useState<string | null>(null);

  useEffect(() => {
    fetchStoreProducts().then(({ products: list }) => setProducts(list));
    fetchStoreCategories().then(setCategories);
    fetchStoreSellers().then(setSellers);
    fetchStoreCoupons().then(setCoupons);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHeroPaused(true);
    }
  }, []);

  // Auto-advance hero every 6.5s unless paused by user or hovered/focused
  useEffect(() => {
    if (heroPaused || heroPointerInside) return;
    const id = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [heroPaused, heroPointerInside]);

  const flashDeals = useMemo(() => {
    const discounted = products
      .filter((p) => getDiscountPercent(p) > 0)
      .sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
    return (discounted.length > 0 ? discounted : products).slice(0, 4);
  }, [products]);

  const tabProducts = useMemo(() => {
    switch (activeTab) {
      case "top":
        return products
          .filter((p) => (Number(p.rating) || 4.8) >= 4.8)
          .slice(0, 8);
      case "deals":
        return products.filter((p) => getDiscountPercent(p) > 0).slice(0, 8);
      case "under100":
        return products.filter((p) => getEffectivePrice(p) < 100).slice(0, 8);
      default:
        return products.slice(0, 8);
    }
  }, [products, activeTab]);

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedVoucher(code);
    pushToast({
      title: `Voucher ${code} Copied!`,
      description: "Apply it inside your Shopping Bag or Checkout.",
      tone: "success",
    });
    window.setTimeout(() => setCopiedVoucher(null), 2400);
  };

  const activeSlide = HERO_SLIDES[heroIndex];

  return (
    <div className="space-y-14 sm:space-y-20 pb-8">
      {/* =========================================
          1. HERO EDITORIAL CAROUSEL
      ========================================= */}
      <section
        aria-label="Featured collections"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6"
      >
        <div
          onMouseEnter={() => setHeroPointerInside(true)}
          onMouseLeave={() => setHeroPointerInside(false)}
          className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800/90 text-white shadow-[0_20px_50px_rgba(15,23,42,0.14)]"
        >
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 lg:p-12">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.07] border border-white/12 text-xs font-semibold text-slate-200">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                {activeSlide.badge}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.035em] leading-[1.06] max-w-3xl">
                {activeSlide.title}
              </h1>

              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                {activeSlide.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={activeSlide.ctaHref}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150"
                >
                  <ShoppingBag size={17} />
                  {activeSlide.ctaLabel}
                  <ArrowRight size={16} />
                </Link>
                <a
                  href={activeSlide.secondaryHref}
                  className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.98] border border-white/15 text-white text-sm font-semibold text-center transition-[background-color,transform] duration-150"
                >
                  {activeSlide.secondaryLabel}
                </a>
              </div>

              {/* Shopper essentials */}
              <div className="pt-4 grid grid-cols-3 gap-4 max-w-md border-t border-white/10">
                <div>
                  <p className="text-sm font-bold text-white">Free delivery</p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    Orders over $100
                  </p>
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Easy returns</p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    30-day window
                  </p>
                </div>
                <div>
                  <p className="text-sm font-bold text-white">
                    Account sync
                  </p>
                  <p className="text-xs text-slate-400">Web & mobile app</p>
                </div>
              </div>
            </div>

            {/* Right Visual Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative aspect-4/3 sm:aspect-square max-w-md mx-auto rounded-2xl overflow-hidden border border-white/12 bg-slate-900">
                {HERO_SLIDES.map((slide, idx) => {
                  const isCurrent = idx === heroIndex;
                  return (
                    <Image
                      key={slide.title}
                      src={slide.image}
                      alt={slide.spotName}
                      fill
                      priority={idx === 0}
                      loading={idx === 0 ? "eager" : "lazy"}
                      fetchPriority={idx === 0 ? "high" : "low"}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 448px"
                      className={`object-cover transition-[opacity,transform] duration-500 ${
                        isCurrent
                          ? "opacity-100 scale-100"
                          : "opacity-0 motion-safe:scale-[1.03] pointer-events-none"
                      }`}
                    />
                  );
                })}

                {/* Floating Spotlight Product Pill */}
                <div className="absolute inset-x-3.5 bottom-3.5 p-3.5 rounded-xl bg-slate-950/88 backdrop-blur-md border border-white/12 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-slate-400 block">
                      Featured item
                    </span>
                    <Link
                      href={`/product/${activeSlide.spotId}`}
                      className="text-sm font-bold text-white hover:text-blue-300 truncate block transition-colors"
                    >
                      {activeSlide.spotName}
                    </Link>
                    <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
                      <span className="text-base font-extrabold text-white">
                        {activeSlide.spotPrice}
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        {activeSlide.spotOldPrice}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const target =
                        products.find((p) => p.id === activeSlide.spotId) ||
                        products[0];
                      if (target) addToCart(target, 1);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 active:scale-[0.97] text-white text-xs font-bold shrink-0 transition-[background-color,transform] duration-150 cursor-pointer"
                  >
                    + Bag
                  </button>
                </div>
              </div>

              {/* Carousel Controls (with WCAG 2.2.2 Pause/Play control) */}
              <div className="flex items-center justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() =>
                    setHeroIndex(
                      (i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
                    )
                  }
                  aria-label="Previous slide"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setHeroIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    aria-current={idx === heroIndex ? "true" : undefined}
                    className={`h-2 rounded-full transition-[width,background-color] duration-200 cursor-pointer ${
                      idx === heroIndex
                        ? "w-7 bg-blue-400"
                        : "w-2 bg-white/30 hover:bg-white/50"
                    }`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setHeroIndex((i) => (i + 1) % HERO_SLIDES.length)
                  }
                  aria-label="Next slide"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setHeroPaused((p) => !p)}
                  aria-label={
                    heroPaused
                      ? "Play slide rotation"
                      : "Pause slide rotation"
                  }
                  className="ml-1 px-2.5 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {heroPaused ? <Play size={13} /> : <Pause size={13} />}
                  <span>{heroPaused ? "Play" : "Pause"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================
          2. TRUST VALUE PILLARS
      ========================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {[
            {
              icon: <Truck size={19} />,
              title: "Free shipping $100+",
              desc: "Standard delivery on $100+ orders",
            },
            {
              icon: <ShieldCheck size={19} />,
              title: "Listed partner stores",
              desc: "Direct from verified store catalogs",
            },
            {
              icon: <Tag size={19} />,
              title: "Promo code savings",
              desc: "Apply active vouchers at checkout",
            },
            {
              icon: <Smartphone size={19} />,
              title: "Web & mobile account",
              desc: "Shared bag, wishlist, and orders",
            },
          ].map((pillar) => (
            <div
              key={pillar.title}
              className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 flex items-center gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200/70 text-slate-700 flex items-center justify-center shrink-0">
                {pillar.icon}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 truncate">
                  {pillar.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                  {pillar.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================
          3. SHOP BY CATEGORY SHOWCASE
      ========================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-semibold text-blue-600">
              Departments
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/categories"
            className="text-sm font-semibold text-slate-700 hover:text-blue-600 inline-flex items-center gap-1 transition-colors"
          >
            All categories <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.slice(0, 5).map((cat) => {
            const meta = getCategoryVisualMeta(cat.name);
            const itemCount = products.filter(
              (p) =>
                p.category_id === cat.id ||
                p.category?.name?.toLowerCase() === cat.name.toLowerCase()
            ).length;

            return (
              <Link
                key={cat.id}
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group relative h-56 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/40 shadow-2xs hover:shadow-md transition-shadow duration-200"
              >
                <Image
                  src={meta.coverImage}
                  alt={cat.name}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                  className="w-full h-full object-cover opacity-85 motion-safe:group-hover:scale-[1.04] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 text-white">
                  <span className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md bg-white/15 backdrop-blur-sm">
                    {itemCount > 0 ? `${itemCount} items` : meta.badge}
                  </span>
                  <h3 className="text-lg font-bold mt-1.5 group-hover:text-blue-300 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-slate-300 line-clamp-1">
                    {cat.description || meta.tagline}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* =========================================
          4. FEATURED DEALS
      ========================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 sm:p-8 text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-white/[0.08] border border-white/10 flex items-center justify-center text-blue-400 shrink-0">
                <Tag size={20} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Fresh price drops
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-md bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200">
                    While stock lasts
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                  Current markdowns across listed partner stores.
                </p>
              </div>
            </div>

            <Link
              href="/deals"
              className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.98] border border-white/12 text-xs font-bold transition-[background-color,transform] duration-150"
            >
              View all deals <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {flashDeals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* =========================================
          5. CURATED PRODUCT COLLECTION WITH TABS
      ========================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-semibold text-blue-600">
              Featured catalog
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              Discover Customer Favorites
            </h2>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-white p-1 rounded-xl border border-slate-200/85">
            {COLLECTION_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {tabProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-sm font-bold tabular-nums transition-[background-color,transform] duration-150"
          >
            Browse complete catalog ({products.length} products)
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* =========================================
          6. INTERACTIVE PROMO VOUCHER VAULT
      ========================================= */}
      <section
        id="vouchers"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24"
      >
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-semibold text-blue-600">
              Checkout savings
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              Store Promo Vouchers
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {coupons.slice(0, 4).map((coupon) => {
            const isCopied = copiedVoucher === coupon.code;
            const badgeLabel =
              coupon.discount_type === "percent"
                ? `${Number(coupon.discount_value)}% OFF`
                : `$${Number(coupon.discount_value)} OFF`;

            return (
              <div
                key={coupon.id}
                className="relative p-5 rounded-2xl bg-white border border-slate-200/85 hover:border-slate-300 transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200/70 text-blue-700 text-xs font-extrabold tabular-nums">
                      {badgeLabel}
                    </span>
                    <Tag size={15} className="text-slate-400" />
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-3">
                    {coupon.description || "Storewide discount voucher"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {Number(coupon.min_order_amount) > 0
                      ? `Min. order $${Number(coupon.min_order_amount).toFixed(0)}`
                      : "No minimum spend required"}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <code className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900 text-xs font-bold tracking-wide">
                    {coupon.code}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(coupon.code)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 active:scale-[0.97] transition-[background-color,transform] duration-150 cursor-pointer ${
                      isCopied
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-900 hover:bg-blue-600 text-white"
                    }`}
                  >
                    {isCopied ? (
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
            );
          })}
        </div>
      </section>

      {/* =========================================
          7. VERIFIED OFFICIAL STORES
      ========================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-semibold text-blue-600">
              Partner directory
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              Partner Stores
            </h2>
          </div>
          <Link
            href="/stores"
            className="text-sm font-semibold text-slate-700 hover:text-blue-600 inline-flex items-center gap-1 transition-colors"
          >
            All stores <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {sellers.slice(0, 3).map((seller) => (
            <div
              key={seller.id}
              className="p-6 rounded-2xl bg-white border border-slate-200/85 hover:border-slate-300 transition-colors flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-bold text-base flex items-center justify-center">
                    {seller.name.charAt(0)}
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-bold tabular-nums">
                    <Star size={12} className="fill-amber-400 text-amber-400" />
                    {Number(seller.rating || 4.9).toFixed(1)}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mt-4 flex items-center gap-1.5">
                  {seller.name}
                  <ShieldCheck size={16} className="text-blue-600 shrink-0" />
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                  {seller.description ||
                    "Listed Blue Panda merchant offering curated catalog items and direct order fulfillment."}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5 tabular-nums">
                  <Store size={13} />
                  {seller.products_count || 5}+ listings
                </span>
                <Link
                  href={`/shop?seller=${seller.id}`}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 transition-colors"
                >
                  Visit store <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================
          8. MOBILE APP ECOSYSTEM BANNER
      ========================================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-slate-950 border border-slate-800 text-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.08] border border-white/12 text-slate-200 text-xs font-semibold">
              <Smartphone size={14} className="text-blue-400" /> Cross-platform
              account
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              Start on the Web. Track Orders on the Blue Panda Mobile App.
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Use one account on the website and mobile app so your bag,
              wishlist, saved addresses, and order status updates stay together.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/register"
                className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs sm:text-sm font-bold transition-[background-color,transform] duration-150"
              >
                Create account
              </Link>
              <Link
                href="/orders"
                className="px-5 py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.98] border border-white/12 text-white text-xs sm:text-sm font-semibold transition-[background-color,transform] duration-150"
              >
                View orders
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="p-5 rounded-2xl bg-white/[0.05] border border-white/12 flex items-center gap-4">
              <Image
                src="/images/logo_panda_blue.png"
                alt="Blue Panda App Icon"
                loading="lazy"
                width={64}
                height={64}
                className="w-16 h-16 rounded-xl"
              />
              <div>
                <p className="text-base font-bold text-white">Blue Panda App</p>
                <p className="text-xs text-blue-300 font-medium">
                  iOS • Android • Web Store
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  One account across every device
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
