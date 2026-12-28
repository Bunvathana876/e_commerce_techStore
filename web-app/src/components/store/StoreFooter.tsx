"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Headphones,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react";

export default function StoreFooter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-900 mt-20">
      {/* Perks Banner */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 text-slate-200 flex items-center justify-center shrink-0">
              <Truck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Free standard delivery
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                On orders over $100
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 text-slate-200 flex items-center justify-center shrink-0">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Verified store catalog
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Direct from listed merchants
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 text-slate-200 flex items-center justify-center shrink-0">
              <RotateCcw size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                30-day return policy
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Simple exchange or refund
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 text-slate-200 flex items-center justify-center shrink-0">
              <Headphones size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Order & account help
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Track orders in one place
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
        {/* Brand Column */}
        <div className="lg:col-span-2 space-y-4">
          <Link href="/" className="inline-flex items-center gap-3">
            <Image
              src="/images/logo_panda_blue.png"
              alt="Blue Panda Logo"
              loading="lazy"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl object-cover border border-white/10"
            />
            <div>
              <span className="text-lg font-bold text-white block leading-none">
                Blue Panda
              </span>
              <span className="text-xs text-slate-400 block mt-1">
                Web & Mobile Marketplace
              </span>
            </div>
          </Link>

          <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
            Shop everyday electronics, footwear, apparel, and essentials across
            the web storefront and the iOS & Android app.
          </p>

          <div className="inline-flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Smartphone size={17} />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">
                Synced with Blue Panda Mobile
              </p>
              <p className="text-[11px] text-slate-400">
                One account for bag, wishlist & order history
              </p>
            </div>
          </div>
        </div>

        {/* Shop Links */}
        <div>
          <h4 className="text-sm font-semibold text-white mb-4">
            Shop catalog
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li>
              <Link href="/shop" className="hover:text-white transition">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/categories" className="hover:text-white transition">
                Browse Categories
              </Link>
            </li>
            <li>
              <Link href="/deals" className="hover:text-white transition">
                Flash Deals & Vouchers
              </Link>
            </li>
            <li>
              <Link href="/stores" className="hover:text-white transition">
                Official Stores
              </Link>
            </li>
          </ul>
        </div>

        {/* Customer Care */}
        <div>
          <h4 className="text-sm font-semibold text-white mb-4">
            Customer hub
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li>
              <Link href="/orders" className="hover:text-white transition">
                Track My Order
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-white transition">
                Saved Wishlist
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-white transition">
                Account & Addresses
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-white transition">
                Sign In / Register
              </Link>
            </li>
            <li>
              <Link
                href="/admin/dashboard"
                className="text-blue-400 hover:text-blue-300 font-semibold transition"
              >
                Merchant & Admin Portal →
              </Link>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div>
          <h4 className="text-sm font-semibold text-white mb-4">
            New arrival updates
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed mb-3">
            Receive occasional updates when new collections and seasonal offers arrive.
          </p>
          {subscribed ? (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 size={15} />
              Saved for this session
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="space-y-2">
              <input
                type="email"
                name="newsletter-email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-[background-color,transform] duration-150 cursor-pointer"
              >
                Subscribe <Send size={13} />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Bottom Copyright */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Blue Panda Marketplace. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <CreditCard size={14} /> Visa • Mastercard • Credit / Debit Card • Cash on Delivery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
