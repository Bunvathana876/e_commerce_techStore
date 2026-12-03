"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  PackageCheck,
  ShieldCheck,
  Tag,
  Truck,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import {
  addressesApi,
  cartApi,
  couponsApi,
  ordersApi,
  paymentsApi,
  settingsApi,
  type ApiAddress,
  type ApiCardPaymentIntent,
  type ApiCoupon,
  type ApiOrder,
} from "@/lib/api";
import StripeCardPaymentPanel from "@/components/store/StripeCardPaymentPanel";
import { getCurrentUser, isLoggedIn } from "@/lib/auth";
import {
  CHECKOUT_PAYMENT_METHODS,
  clearDurableCheckoutKey,
  completeCardCheckoutConfirmation,
  createCheckoutSubmissionLock,
  DEFAULT_CHECKOUT_PAYMENT_METHOD,
  executeCheckoutOrder,
  getOrCreateDurableCheckoutKey,
  getOrderPaymentPresentation,
  isCardPaymentMethod,
} from "@/lib/checkout-security";
import { getEffectivePrice, resolveProductImage } from "@/lib/store-catalog";
import {
  getCartTotals,
  useShopStore,
  type StoreShippingRules,
} from "@/lib/store";

const PAYMENT_METHOD_ICONS: Record<string, LucideIcon> = {
  "Cash on Delivery": Banknote,
  "Credit / Debit Card": CreditCard,
};

export default function CheckoutPage() {
  const items = useShopStore((s) => s.items);
  const appliedCoupon = useShopStore((s) => s.appliedCoupon);
  const clearCart = useShopStore((s) => s.clearCart);
  const applyCouponCode = useShopStore((s) => s.applyCouponCode);
  const removeCoupon = useShopStore((s) => s.removeCoupon);
  const pushToast = useShopStore((s) => s.pushToast);

  const submissionLockRef = useRef(createCheckoutSubmissionLock());
  const checkoutIdempotencyKeyRef = useRef<string | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<ApiAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | "new">("new");
  const [availableCoupons, setAvailableCoupons] = useState<ApiCoupon[]>([]);

  // Semantic autofill-ready address form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [saveAddressForLater, setSaveAddressForLater] = useState(true);

  const [paymentMethod, setPaymentMethod] = useState(
    DEFAULT_CHECKOUT_PAYMENT_METHOD
  );
  const [cardGatewayConfigured, setCardGatewayConfigured] = useState(false);
  const [enableCardPayment, setEnableCardPayment] = useState(true);
  const [enableCodPayment, setEnableCodPayment] = useState(true);
  const [shippingRules, setShippingRules] = useState<StoreShippingRules>({});
  const [estimatedDeliveryDays, setEstimatedDeliveryDays] = useState("1-3");
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState(false);
  const [settingsRetry, setSettingsRetry] = useState(0);
  const [stripePublishableKey, setStripePublishableKey] = useState<string | null>(null);
  const [pendingCardPayment, setPendingCardPayment] = useState<{
    order: ApiOrder;
    cardIntent: ApiCardPaymentIntent;
  } | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<ApiOrder | null>(null);

  const totals = getCartTotals(items, appliedCoupon, shippingRules);
  const authenticated = isLoggedIn();
  const currentUser = getCurrentUser();

  useEffect(() => {
    let active = true;
    setSettingsLoading(true);
    setSettingsError(false);
    settingsApi
      .getPublic()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) throw new Error("Store settings unavailable");
        const cfg = res.data;
        const parsedMin = Number(cfg.free_shipping_min);
        const parsedFee = Number(cfg.standard_shipping_fee);
        setShippingRules({
          freeShippingThreshold: Number.isFinite(parsedMin) ? parsedMin : undefined,
          standardShippingFee: Number.isFinite(parsedFee) ? parsedFee : undefined,
        });
        if (cfg.estimated_delivery_days) {
          setEstimatedDeliveryDays(cfg.estimated_delivery_days);
        }
        const allowCard = cfg.enable_card_payment !== false;
        const allowCod = cfg.enable_cod_payment !== false;
        setEnableCardPayment(allowCard);
        setEnableCodPayment(allowCod);
        setPaymentMethod((prev) => {
          if (isCardPaymentMethod(prev) && !allowCard && allowCod) {
            return "Cash on Delivery";
          }
          if (!isCardPaymentMethod(prev) && !allowCod && allowCard) {
            return "Credit / Debit Card";
          }
          return prev;
        });
      })
      .catch(() => {
        if (active) setSettingsError(true);
      })
      .finally(() => {
        if (active) setSettingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [settingsRetry]);

  // Populate user data and fetch saved addresses / coupons
  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.name || "");
      setEmail(currentUser.email || "");
      setPhone(currentUser.phone || "");
    }

    if (authenticated) {
      addressesApi
        .list()
        .then((res) => {
          if (res.data && res.data.length > 0) {
            setSavedAddresses(res.data);
            const def = res.data.find((a) => a.is_default) || res.data[0];
            setSelectedAddressId(def.id);
          }
        })
        .catch(() => {});
    }

    // Fetch live backend promotional coupons for quick-fill chips
    couponsApi
      .available()
      .then((res) => {
        if (res.data && Array.isArray(res.data)) {
          setAvailableCoupons(res.data.filter((c) => c.is_active));
        }
      })
      .catch(() => {});

    paymentsApi
      .getConfig()
      .then((res) => {
        if (res.success && res.data) {
          setCardGatewayConfigured(Boolean(res.data.card_gateway_configured));
          setStripePublishableKey(res.data.stripe_publishable_key || null);
        }
      })
      .catch(() => {});
  }, [authenticated, currentUser]);

  // Complete 3DS bank-redirect confirmation when returning with ?order_id=&payment_intent=
  useEffect(() => {
    if (!authenticated || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paymentIntentId = params.get("payment_intent");
    const redirectStatus = params.get("redirect_status");
    const orderIdParam = params.get("order_id");
    if (!paymentIntentId || !orderIdParam || redirectStatus !== "succeeded") return;
    const parsedOrderId = Number(orderIdParam);
    if (!Number.isInteger(parsedOrderId) || parsedOrderId <= 0) return;

    let active = true;
    (async () => {
      try {
        const orderRes = await ordersApi.get(parsedOrderId);
        if (!active || !orderRes.success || !orderRes.data) return;
        const confirmed = await completeCardCheckoutConfirmation({
          order: orderRes.data,
          paymentIntentId,
          confirmCardPayment: paymentsApi.confirmCardPayment,
          clearClientCart: clearCart,
        });
        if (!active) return;
        clearDurableCheckoutKey();
        checkoutIdempotencyKeyRef.current = null;
        window.history.replaceState({}, "", "/checkout");
        setPendingCardPayment(null);
        setPlacedOrder(confirmed);
      } catch (err: unknown) {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Could not verify returned card authorization."
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [authenticated, clearCart]);

  const handleApplyCoupon = async (codeToApply?: string) => {
    const code = (codeToApply || promoInput).trim().toUpperCase();
    if (!code) return;

    setCouponLoading(true);
    setErrorMessage(null);
    try {
      await applyCouponCode(code);
      setPromoInput("");
      pushToast({
        title: "Coupon Applied",
        description: `Promo code ${code} has been successfully applied to your order.`,
        tone: "success",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid or expired promo code.";
      setErrorMessage(msg);
      pushToast({
        title: "Coupon Error",
        description: msg,
        tone: "error",
      });
    } finally {
      setCouponLoading(false);
    }
  };

  const isCardSelected = isCardPaymentMethod(paymentMethod);
  const cardBlocked = isCardSelected && (!enableCardPayment || !cardGatewayConfigured);
  const codBlocked = !isCardSelected && !enableCodPayment;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || submissionLockRef.current.isLocked()) return;

    if (settingsLoading || settingsError) {
      setErrorMessage("Delivery and payment settings are unavailable. Retry loading before placing your order.");
      return;
    }

    if (!authenticated) {
      setErrorMessage(
        "Please sign in before placing your order. Guest checkout is not available on Blue Panda."
      );
      return;
    }

    if (isCardSelected && !enableCardPayment) {
      setErrorMessage(
        "Credit / Debit Card checkout is currently disabled by store settings."
      );
      return;
    }

    if (codBlocked) {
      setErrorMessage(
        "Cash on Delivery is currently disabled by store settings. Please choose another enabled payment method."
      );
      return;
    }

    if (cardBlocked) {
      setErrorMessage(
        "Live Credit / Debit Card gateway is not configured on the server yet. Please select Cash on Delivery (COD) to place your order."
      );
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      let resolvedAddressText = "";
      if (selectedAddressId !== "new") {
        const picked = savedAddresses.find((a) => a.id === selectedAddressId);
        if (picked) {
          resolvedAddressText = [
            picked.full_name,
            picked.phone,
            picked.address_line,
            picked.city,
            picked.postal_code,
          ]
            .filter(Boolean)
            .join(", ");
        }
      } else {
        resolvedAddressText = [
          fullName.trim(),
          phone.trim(),
          streetAddress.trim(),
          city.trim(),
          postalCode.trim(),
        ]
          .filter(Boolean)
          .join(", ");
      }

      if (!resolvedAddressText) {
        throw new Error("Please provide your delivery address.");
      }

      const checkoutItems = items.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
      }));

      const durableKey = getOrCreateDurableCheckoutKey(checkoutItems);
      checkoutIdempotencyKeyRef.current = durableKey;

      const result = await executeCheckoutOrder({
        lock: submissionLockRef.current,
        isAuthenticated: true,
        items: checkoutItems,
        shippingAddress: resolvedAddressText,
        shippingAddressId:
          selectedAddressId !== "new" ? selectedAddressId : undefined,
        newAddressToSave:
          selectedAddressId === "new" && saveAddressForLater
            ? {
                full_name: fullName.trim(),
                phone: phone.trim(),
                address_line: streetAddress.trim(),
                city: city.trim(),
                postal_code: postalCode.trim() || undefined,
                is_default: savedAddresses.length === 0,
              }
            : undefined,
        paymentMethod,
        cardGatewayConfigured,
        deferCartClearForCardConfirmation: isCardSelected && cardGatewayConfigured,
        phone: phone.trim() || undefined,
        fullName: fullName.trim() || undefined,
        couponCode: appliedCoupon?.code || undefined,
        idempotencyKey: durableKey,
        deps: {
          createAddress: addressesApi.create,
          reconcileServerCart: cartApi.reconcile,
          createOrder: ordersApi.create,
          createCardIntent: cardGatewayConfigured ? paymentsApi.createCardIntent : undefined,
          clearClientCart: clearCart,
        },
      });

      if (result.status === "duplicate_blocked") {
        return;
      }

      if (result.status === "requires_card_confirmation") {
        setPendingCardPayment({
          order: result.order,
          cardIntent: result.cardIntent,
        });
        return;
      }

      clearDurableCheckoutKey();
      checkoutIdempotencyKeyRef.current = null;
      setPlacedOrder(result.order);
      pushToast({
        title: `Order #${result.order.id} Confirmed!`,
        description: "Your order has been recorded.",
        tone: "success",
      });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not complete your order. Please verify your details."
      );
    } finally {
      if (!submissionLockRef.current.isLocked()) {
        setSubmitting(false);
      }
    }
  };

  const handleCardPaymentSucceeded = async (paymentIntentId: string) => {
    if (!pendingCardPayment) return;
    const confirmedOrder = await completeCardCheckoutConfirmation({
      order: pendingCardPayment.order,
      paymentIntentId,
      confirmCardPayment: paymentsApi.confirmCardPayment,
      clearClientCart: clearCart,
    });
    clearDurableCheckoutKey();
    checkoutIdempotencyKeyRef.current = null;
    setPendingCardPayment(null);
    setPlacedOrder(confirmedOrder);
    pushToast({
      title: `Payment Confirmed for Order #${confirmedOrder.id}!`,
      description: "Your Credit / Debit Card payment has been verified.",
      tone: "success",
    });
  };

  // ==========================================
  // PHASE 8: ORDER CONFIRMED CELEBRATION VIEW
  // ==========================================
  if (placedOrder) {
    const paymentMeta = getOrderPaymentPresentation(placedOrder);
    return (
      <div className="min-h-[75vh] bg-[#F5F8FD]/60 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-[2.5rem] border border-slate-200/80 p-8 sm:p-12 shadow-xl text-center space-y-8">
            {/* Header Success Badge */}
            <div className="w-22 h-22 rounded-3xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
              <PackageCheck size={44} />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-2">
                <CheckCircle2 size={13} className="text-emerald-600" />
                Order recorded
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight">
                Thank You for Your Order!
              </h1>
              <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
                Your order{" "}
                <strong className="text-ink font-bold">
                  #{placedOrder.id}
                </strong>{" "}
                is verified and our warehouse crew is preparing your items for courier dispatch.
              </p>
            </div>

            {/* Order Details Breakdown Box */}
            <div className="text-left p-6 sm:p-7 rounded-3xl bg-slate-50/80 border border-slate-200/80 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2 pb-3 border-b border-slate-200/80">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Order Reference
                </span>
                <span className="bp-price text-sm font-bold text-ink">
                  #{placedOrder.id}
                </span>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Processing Status</span>
                <span className="font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  {paymentMeta.orderStatusLabel}
                </span>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Payment Method</span>
                <span className="font-bold text-slate-900">
                  {placedOrder.payment_method}
                </span>
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Payment Status</span>
                <span
                  className={`font-bold px-2.5 py-0.5 rounded-full text-xs uppercase tracking-wide ${
                    paymentMeta.isPaid
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {paymentMeta.paymentStatusLabel}
                </span>
              </div>

              <div className="flex flex-wrap justify-between items-start gap-2 text-xs pt-1">
                <span className="text-slate-500 font-semibold">Delivery Destination</span>
                <span className="font-bold text-slate-800 text-right max-w-sm leading-relaxed">
                  {placedOrder.shipping_address}
                </span>
              </div>

              {/* Items in this order */}
              <div className="pt-4 border-t border-slate-200 space-y-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Order Items ({placedOrder.items?.length || 0})
                </p>
                {placedOrder.items?.map((oi) => (
                  <div
                    key={oi.id}
                    className="flex justify-between items-center text-xs text-slate-700"
                  >
                    <span className="font-medium truncate max-w-xs">
                      {oi.product_name}{" "}
                      <span className="text-slate-400 font-normal">
                        × {oi.quantity}
                      </span>
                    </span>
                    <span className="font-bold font-mono">
                      ${Number(oi.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-base font-bold text-ink">
                <span>{paymentMeta.totalLabel}</span>
                <span className="text-brand bp-price text-xl">
                  ${Number(placedOrder.total).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Next Steps Timeline */}
            <div className="space-y-3 rounded-3xl bg-paper p-6 text-left ring-1 ring-line">
              <h3 className="text-sm font-semibold text-ink">What happens next</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                <div className="p-3 rounded-2xl bg-white/80 border border-slate-200/60">
                  <span className="font-bold text-ink block mb-1">
                    1. Warehouse Allocation
                  </span>
                  Physical inspection and anti-static packaging of your hardware.
                </div>
                <div className="p-3 rounded-2xl bg-white/80 border border-slate-200/60">
                  <span className="font-bold text-ink block mb-1">
                    2. Courier Handover
                  </span>
                  Standard dispatch in 1–3 business days with tracking updates.
                </div>
                <div className="p-3 rounded-2xl bg-white/80 border border-slate-200/60">
                  <span className="font-bold text-ink block mb-1">
                    3. Safe Delivery
                  </span>
                  Parcel inspection upon arrival; cash collected if COD selected.
                </div>
              </div>
            </div>

            {/* Action CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <Link
                href="/orders"
                className="px-7 py-3.5 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-blue-600/20 transition active:scale-98"
              >
                Track Order in Account <ArrowRight size={16} />
              </Link>
              <Link
                href="/shop"
                className="px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition active:scale-98"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (pendingCardPayment) {
    const resolvedPublishableKey =
      pendingCardPayment.cardIntent.publishable_key ||
      stripePublishableKey ||
      "";
    return (
      <div className="min-h-[75vh] bg-[#F5F8FD]/60 py-12 sm:py-16">
        <div className="bp-container">
          <StripeCardPaymentPanel
            orderId={pendingCardPayment.order.id}
            amount={Number(pendingCardPayment.cardIntent.amount || pendingCardPayment.order.total)}
            currency={pendingCardPayment.cardIntent.currency || "USD"}
            clientSecret={pendingCardPayment.cardIntent.client_secret}
            publishableKey={resolvedPublishableKey}
            onPaymentSucceeded={handleCardPaymentSucceeded}
            onCancelCardStep={() => {
              setPendingCardPayment(null);
              setErrorMessage(
                `Order #${pendingCardPayment.order.id} is saved as unpaid. Complete card payment or choose Cash on Delivery.`
              );
            }}
          />
        </div>
      </div>
    );
  }

  // ==========================================
  // EMPTY CART GUARD
  // ==========================================
  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] bg-[#F5F8FD]/60 flex items-center justify-center py-16">
        <div className="max-w-md mx-auto px-4 text-center">
          <div className="bg-white rounded-[2.5rem] border border-slate-200/80 p-8 sm:p-12 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-brand flex items-center justify-center mx-auto mb-4">
              <Lock size={28} />
            </div>
            <h1 className="text-2xl font-bold text-ink">
              Your Shopping Bag is Empty
            </h1>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              Before proceeding to checkout, please add items to your shopping bag from our catalog.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-brand hover:bg-brand-hover text-white text-sm font-semibold transition shadow-md shadow-blue-600/20 active:scale-98"
            >
              Browse Shop Catalog <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN CHECKOUT FORM & FLOW
  // ==========================================
  return (
    <div className="pb-20">
      <div className="bp-container pt-8 sm:pt-10">
        {/* Navigation Breadcrumb & Stepper Header */}
        <div className="mb-8 space-y-4">
          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Back to bag
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold text-ink sm:text-5xl">Checkout</h1>
            </div>

            {/* Step outline: the three sections below, in order */}
            <ol aria-label="Checkout steps" className="flex items-center gap-2 text-sm text-muted">
              {["Delivery", "Shipping", "Payment"].map((step, index) => (
                <li key={step} className="flex items-center gap-2">
                  {index > 0 && <span aria-hidden="true" className="h-px w-5 bg-line-strong" />}
                  <span className="bp-price flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <span className="font-medium text-ink">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* User Authentication Status Banner */}
        {authenticated ? (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 text-sm ring-1 ring-line">
            <div className="flex items-center gap-2.5">
              <div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-ink">
                <UserCheck size={17} />
              </div>
              <div>
                <span className="font-semibold text-ink">
                  Signed in as {currentUser?.name || "Customer"}
                </span>
                <span className="ml-2 text-muted">
                  ({currentUser?.email || ""})
                </span>
                <p className="text-xs text-muted">
                  This order will appear under Orders in your account.
                </p>
              </div>
            </div>
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center rounded-xl border border-line-strong px-4 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              Account details
            </Link>
          </div>
        ) : (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:p-5">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Sign in to place your order</p>
                <p className="mt-0.5 text-amber-900/80">
                  Orders are linked to an account so you can track delivery and see receipts.
                </p>
              </div>
            </div>
            <Link
              href="/login?redirect=/checkout"
              className="bp-press inline-flex min-h-11 items-center rounded-xl bg-ink px-5 text-sm font-semibold text-white hover:bg-brand"
            >
              Sign in or create account
            </Link>
          </div>
        )}

        {(settingsLoading || settingsError) && (
          <div role={settingsError ? "alert" : "status"} className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <span>{settingsError ? "Delivery fees and payment options could not be verified." : "Checking delivery fees and payment options…"}</span>
            {settingsError && (
              <button type="button" onClick={() => { setErrorMessage(null); setSettingsRetry((value) => value + 1); }} className="min-h-11 rounded-lg border border-amber-300 bg-white px-4 font-semibold hover:bg-amber-100">
                Retry loading
              </button>
            )}
          </div>
        )}

        {/* Error message banner */}
        {errorMessage && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-8 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
          >
            <AlertCircle size={18} aria-hidden="true" className="shrink-0 text-rose-700" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12"
        >
          {/* Left Column: Form Steps */}
          <div className="space-y-6 lg:col-span-7">
            {/* STEP 1: DELIVERY ADDRESS & CONTACT */}
            <section className="rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <h2 className="flex items-center gap-3 text-xl font-bold text-ink">
                  <span className="bp-price flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-xs font-semibold text-white">
                    1
                  </span>
                  Delivery address
                </h2>
                {!authenticated && (
                  <Link
                    href="/login?redirect=/checkout"
                    className="text-sm font-medium text-brand underline-offset-4 hover:underline"
                  >
                    Have an account? Sign in
                  </Link>
                )}
              </div>

              {/* Saved Address Selector */}
              {savedAddresses.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-ink">
                    Saved addresses
                  </p>
                  <div className="space-y-2.5">
                    {savedAddresses.map((addr) => {
                      const isSelected = selectedAddressId === addr.id;
                      return (
                        <label
                          key={addr.id}
                          className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                            isSelected
                              ? "border-brand bg-brand-soft ring-1 ring-brand"
                              : "border-line-strong bg-white hover:border-ink"
                          }`}
                        >
                          <input
                            type="radio"
                            name="saved-address"
                            checked={isSelected}
                            onChange={() => setSelectedAddressId(addr.id)}
                            className="mt-1 h-4 w-4 accent-brand"
                          />
                          <div className="text-xs flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-ink">
                                {addr.full_name}
                              </span>
                              <span className="text-slate-400">•</span>
                              <span className="font-semibold text-slate-600">
                                {addr.phone}
                              </span>
                              {addr.is_default && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-brand text-[11px] font-bold uppercase tracking-wider">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 mt-1 leading-relaxed">
                              {addr.address_line}, {addr.city}{" "}
                              {addr.postal_code || ""}
                            </p>
                          </div>
                        </label>
                      );
                    })}

                    <label
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer text-xs font-bold transition ${
                        selectedAddressId === "new"
                          ? "border-brand bg-blue-50/40 text-brand ring-1 ring-[#245BE7]"
                          : "border-slate-200 text-slate-700 bg-white hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="saved-address"
                        checked={selectedAddressId === "new"}
                        onChange={() => setSelectedAddressId("new")}
                        className="h-4 w-4 accent-brand"
                      />
                      <span>Ship to a new delivery address</span>
                    </label>
                  </div>
                </div>
              )}

              {/* New Address Input Form */}
              {(selectedAddressId === "new" || savedAddresses.length === 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="checkout-name"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Full Name *
                    </label>
                    <input
                      id="checkout-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="min-h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Email Address *
                    </label>
                    <input
                      id="checkout-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="min-h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Mobile Phone (Courier Contact) *
                    </label>
                    <input
                      id="checkout-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+855 12 345 678"
                      className="min-h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="checkout-street"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Street Address, Building & Unit *
                    </label>
                    <textarea
                      id="checkout-street"
                      name="address"
                      rows={3}
                      autoComplete="street-address"
                      required
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="Street #, Building, Apartment/Suite, Landmark"
                      className="min-h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm resize-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-city"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      City / Province *
                    </label>
                    <input
                      id="checkout-city"
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Phnom Penh"
                      className="min-h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-postal"
                      className="mb-1.5 block text-sm font-medium text-ink"
                    >
                      Postal Code (Optional)
                    </label>
                    <input
                      id="checkout-postal"
                      name="postal-code"
                      type="text"
                      autoComplete="postal-code"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="12000"
                      className="min-h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
                    />
                  </div>

                  {authenticated && (
                    <label className="sm:col-span-2 flex items-center gap-2.5 text-xs font-bold text-slate-600 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={saveAddressForLater}
                        onChange={(e) => setSaveAddressForLater(e.target.checked)}
                        className="h-5 w-5 rounded accent-brand"
                      />
                      Save this address to my account for faster checkout next time
                    </label>
                  )}
                </div>
              )}
            </section>

            {/* STEP 2: SHIPPING METHOD */}
            <section className="rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <h2 className="flex items-center gap-3 text-xl font-bold text-ink">
                  <span className="bp-price flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-xs font-semibold text-white">
                    2
                  </span>
                  Shipping Service
                </h2>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Truck size={14} className="text-brand" />
                  Standard delivery
                </div>
              </div>

              {/* Shipping Method Tile */}
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-brand bg-blue-50/30 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center shrink-0">
                    <Truck size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-ink">
                        Standard Courier Delivery
                      </span>
                      {!settingsLoading && !settingsError && totals.shipping === 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
                          Free Shipping
                        </span>
                      ) : !settingsLoading && !settingsError ? (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold uppercase tracking-wider">
                          Flat Rate
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {settingsLoading || settingsError ? "Delivery estimate unavailable until settings load." : `Estimated delivery: ${estimatedDeliveryDays} business days. Timing may vary.`}
                    </p>
                    {!settingsLoading && !settingsError && totals.amountToFreeShipping > 0 ? (
                      <p className="text-xs font-bold text-brand mt-1.5">
                        Add ${totals.amountToFreeShipping.toFixed(2)} more to unlock FREE standard shipping.
                      </p>
                    ) : !settingsLoading && !settingsError ? (
                      <p className="text-xs font-bold text-emerald-700 mt-1.5 flex items-center gap-1">
                        <Check size={12} /> Free shipping requirement satisfied (${totals.freeShippingThreshold.toFixed(0)}+ order).
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-base font-bold text-ink">
                    {settingsLoading || settingsError ? "—" : totals.shipping === 0 ? "FREE" : `$${totals.shipping.toFixed(2)}`}
                  </span>
                </div>
              </div>
            </section>

            {/* STEP 3: PAYMENT METHOD */}
            <section className="rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <h2 className="flex items-center gap-3 text-xl font-bold text-ink">
                  <span className="bp-price flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-xs font-semibold text-white">
                    3
                  </span>
                  Payment Method
                </h2>
                <div className="flex items-center gap-1 text-xs font-bold text-slate-400">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  Payment options
                </div>
              </div>

              <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <legend className="sr-only">Choose a payment method</legend>
                {CHECKOUT_PAYMENT_METHODS.map((pm) => {
                  const Icon = PAYMENT_METHOD_ICONS[pm.id] || CreditCard;
                  const active = paymentMethod === pm.id;
                  const isCard = isCardPaymentMethod(pm.id);
                  const methodEnabled = !settingsLoading && !settingsError && (isCard ? enableCardPayment : enableCodPayment);
                  const badgeLabel = settingsLoading
                    ? "CHECKING"
                    : settingsError
                    ? "UNAVAILABLE"
                    : !methodEnabled
                    ? "DISABLED"
                    : isCard
                    ? cardGatewayConfigured
                      ? "ACTIVE"
                      : "SETUP REQUIRED"
                    : "ACTIVE";
                  const badgeTone = !methodEnabled
                    ? "bg-slate-200 text-slate-600"
                    : isCard && !cardGatewayConfigured
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800";

                  return (
                    <label
                      key={pm.id}
                      className={`flex items-start gap-3 p-4 rounded-2xl border transition ${
                        !methodEnabled
                          ? "opacity-55 cursor-not-allowed border-slate-200 bg-slate-50"
                          : active
                          ? "cursor-pointer border-brand bg-blue-50/50 ring-2 ring-[#245BE7]/20"
                          : "cursor-pointer border-line-strong bg-white hover:border-ink"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment-method"
                        disabled={!methodEnabled}
                        checked={active}
                        onChange={() => {
                          if (methodEnabled) setPaymentMethod(pm.id);
                        }}
                        className="mt-1 h-4 w-4 accent-brand"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Icon size={16} className="text-brand shrink-0" />
                          <span className="text-xs font-bold text-ink">
                            {pm.title}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${badgeTone}`}>
                            {badgeLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 leading-snug">
                          {pm.subtitle}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </fieldset>

              {!settingsLoading && !settingsError && cardBlocked && (
                <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <Clock size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {!enableCardPayment ? (
                      <>
                        <strong>Card Payments Disabled:</strong> Credit / Debit Card checkout is disabled in store settings. Switch to <strong>Cash on Delivery (COD)</strong>.
                      </>
                    ) : (
                      <>
                        <strong>Card Gateway Not Configured:</strong> Configure Stripe API credentials on the backend to accept live Credit / Debit Card payments, or switch to <strong>Cash on Delivery (COD)</strong>.
                      </>
                    )}
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Order Review & Sticky Summary */}
          <aside className="space-y-6 rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:col-span-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-ink">
                Order Summary
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-brand text-xs font-bold">
                {totals.totalItems} {totals.totalItems === 1 ? "item" : "items"}
              </span>
            </div>

            {/* Itemized Cart Items Scrollable List */}
            <div className="max-h-72 overflow-y-auto space-y-3 pr-1 divide-y divide-slate-100">
              {items.map((item) => {
                const unit = getEffectivePrice(item.product);
                return (
                  <div key={item.key} className="pt-3 first:pt-0 flex items-center gap-3">
                    <img
                      src={resolveProductImage(item.product)}
                      alt={item.product.name}
                      loading="lazy"
                      width={56}
                      height={56}
                      className="w-14 h-14 rounded-xl object-contain bg-slate-50 border border-slate-100 shrink-0 p-1"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-ink truncate">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Qty {item.quantity}
                        {item.variant ? ` • ${item.variant}` : ""}
                        <span className="ml-1 text-slate-500 font-medium">
                          (@ ${unit.toFixed(2)})
                        </span>
                      </p>
                    </div>
                    <span className="text-xs bp-price font-bold text-ink shrink-0">
                      ${(unit * item.quantity).toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Promo Code Input & Dynamic Coupons */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <label
                htmlFor="checkout-promo"
                className="block text-sm font-medium text-ink"
              >
                Promotional Voucher
              </label>

              {appliedCoupon ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  <span className="font-bold flex items-center gap-1.5">
                    <Tag size={14} className="text-emerald-600" />
                    {appliedCoupon.code} (-${totals.discount.toFixed(2)})
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="font-bold text-emerald-700 hover:text-rose-600 hover:underline cursor-pointer transition text-xs"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="checkout-promo"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[#245BE7] focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    disabled={couponLoading || !promoInput.trim()}
                    className="px-5 py-2.5 rounded-xl bg-ink hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer active:scale-98"
                  >
                    {couponLoading ? "..." : "Apply"}
                  </button>
                </div>
              )}

              {/* Verified Active Promo Chips */}
              {!appliedCoupon && availableCoupons.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Active Store Vouchers
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCoupons.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-brand flex items-center gap-1 transition cursor-pointer active:scale-95"
                      >
                        <Tag size={10} />
                        {c.code}
                        <span className="text-slate-400 font-normal">
                          ({c.discount_type === "percentage" ? `${c.discount_value}%` : `$${c.discount_value}`})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pricing Breakdown */}
            <div className="space-y-2.5 text-xs text-slate-600 pt-4 border-t border-slate-100">
              <div className="flex justify-between">
                <span>Hardware Subtotal</span>
                <span className="bp-price font-bold text-slate-900">
                  ${totals.subtotal.toFixed(2)}
                </span>
              </div>

              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span className="flex items-center gap-1">
                    <Tag size={12} />
                    Promo Discount ({appliedCoupon?.code})
                  </span>
                  <span className="font-mono">
                    -${totals.discount.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Standard Delivery</span>
                <span className="bp-price font-bold text-slate-900">
                  {settingsLoading || settingsError ? (
                    "—"
                  ) : totals.shipping === 0 ? (
                    <span className="text-emerald-700 font-bold">FREE</span>
                  ) : (
                    `$${totals.shipping.toFixed(2)}`
                  )}
                </span>
              </div>

              <div className="flex justify-between items-center text-lg font-bold text-ink pt-4 border-t border-slate-200">
                <span>Total Due</span>
                <span className="bp-price text-2xl text-brand">
                  {settingsLoading || settingsError ? "—" : `$${totals.total.toFixed(2)}`}
                </span>
              </div>
            </div>

            {/* Submit Order Action Button */}
            {!authenticated ? (
              <Link
                href="/login?redirect=/checkout"
                className="bp-press min-h-13 w-full px-6 rounded-xl bg-brand hover:bg-brand-hover text-white text-sm font-bold flex items-center justify-center gap-2 shadow-none transition text-center active:scale-98"
              >
                <Lock size={16} aria-hidden="true" />
                {settingsLoading || settingsError ? "Sign in to place order" : `Sign in to place order · $${totals.total.toFixed(2)}`}
              </Link>
            ) : settingsLoading || settingsError ? (
              <button type="button" disabled className="min-h-13 w-full rounded-xl bg-slate-100 px-6 text-sm font-semibold text-slate-600">
                {settingsLoading ? "Checking checkout options…" : "Retry checkout settings to continue"}
              </button>
            ) : cardBlocked || codBlocked ? (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="bp-press min-h-13 w-full px-6 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 text-sm font-bold flex items-center justify-center gap-2 cursor-not-allowed shadow-none"
                >
                  <Lock size={16} aria-hidden="true" />
                  {codBlocked
                    ? "Cash on Delivery disabled in settings"
                    : !enableCardPayment
                    ? "Card payments disabled in settings"
                    : "Card gateway not configured yet"}
                </button>
                <p className="text-xs text-center text-amber-800 font-bold bg-amber-50 py-2 px-3 rounded-xl border border-amber-200">
                  {codBlocked
                    ? "Select Credit / Debit Card above to proceed with your order."
                    : "Select Cash on Delivery (COD) above to proceed with your order."}
                </p>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="bp-press min-h-13 w-full px-6 rounded-xl bg-brand hover:bg-brand-hover disabled:opacity-55 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-none transition cursor-pointer active:scale-98"
              >
                <Lock size={16} aria-hidden="true" />
                {submitting
                  ? "Placing your order…"
                  : `Place order · $${totals.total.toFixed(2)}`}
              </button>
            )}

            {/* Buyer Trust Guarantees */}
            <div className="space-y-2 border-t border-line pt-4 text-sm text-muted">
              <p className="flex items-center gap-2">
                <Truck size={16} aria-hidden="true" className="shrink-0 text-ink" />
                <span>Delivery timing is estimated and may vary</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck size={16} aria-hidden="true" className="shrink-0 text-ink" />
                <span>Prices, stock and promo codes are re-checked when you place the order</span>
              </p>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
