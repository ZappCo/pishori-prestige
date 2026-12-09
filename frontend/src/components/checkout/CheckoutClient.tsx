"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { DELIVERY_METHODS, KENYAN_COUNTIES, formatKES } from "@/lib/constants";
import type { SavedAddress, StoreSettings } from "@/lib/db/types";

type CheckoutStep = 1 | 2 | 3 | 4;

export function CheckoutClient({ initialSettings }: { initialSettings: StoreSettings }) {
  const router = useRouter();
  const { user, openAuthModal } = useAuth();
  const { items, subtotalKes, clearCart } = useCart();
  const { showToast } = useToast();

  const [step, setStep] = useState<CheckoutStep>(1);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

  // Step 1: Customer info
  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");

  // Step 2: Delivery info
  const [county, setCounty] = useState<string>("Nairobi");
  const [town, setTown] = useState("");
  const [estateArea, setEstateArea] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<
    "nairobi_dispatch" | "upcountry_courier" | "pickup_point"
  >("nairobi_dispatch");
  const [saveAddress, setSaveAddress] = useState(true);
  const [addressLabel, setAddressLabel] = useState("Home");

  // Step 4: Manual order confirmation
  const paymentProvider = "pilot";
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/account/addresses")
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((d: { addresses?: SavedAddress[] }) => {
        if (!active) return;
        setCustomerName((prev) => prev || user.name);
        if (user.phone) {
          setCustomerPhone((prev) => prev || user.phone || "");
        }
        const list = d.addresses ?? [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setCounty(def.county);
          setTown(def.town);
          setEstateArea(def.estateArea);
          setDeliveryInstructions(def.instructions || "");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);


  // Delivery fee preview (authoritative calculation also happens on server)
  const threshold = Number(initialSettings.free_delivery_threshold_kes || 0);
  const deliveryFeeKes =
    threshold > 0 && subtotalKes >= threshold
      ? 0
      : deliveryMethod === "pickup_point"
      ? Number(initialSettings.delivery_pickup_fee || 0)
      : deliveryMethod === "nairobi_dispatch" || county === "Nairobi"
      ? Number(initialSettings.delivery_nairobi_fee || 250)
      : Number(initialSettings.delivery_upcountry_fee || 450);

  const totalKes = subtotalKes + deliveryFeeKes;

  if (!user) {
    return <div className="max-w-xl mx-auto px-4 py-16 text-center"><h1 className="font-serif text-3xl font-semibold text-[#102D25]">Sign in to checkout</h1><p className="mt-3 text-sm">Sign in or create an account to complete your order. Your cart is saved.</p><button type="button" onClick={() => openAuthModal("/checkout")} className="mt-6 min-h-12 rounded-sm bg-[#173F32] text-white px-6">Sign in or create account</button></div>;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#102D25]">Your cart is empty</h1>
        <p className="mt-2 text-sm text-[#242822]/75">
          Add Pure Mwea Pishori Rice to your cart before starting checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#173F32] text-[#FAF8F1] px-7 py-3 text-xs font-bold uppercase tracking-wider"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  const handlePlaceOrderAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setSubmitting(true);

    try {
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          county,
          town,
          estateArea,
          deliveryInstructions,
          deliveryMethod,
          paymentProvider,
          saveAddress,
          addressLabel,
          items: items.map((i) => ({ variationId: i.variationId, quantity: i.quantity })),
        }),
      });

      const orderData = (await orderRes.json()) as { order?: { orderNumber: string }; error?: string };
      if (!orderRes.ok || !orderData.order) {
        throw new Error(orderData.error || "Unable to create order.");
      }

      const orderNumber = orderData.order.orderNumber;

      clearCart();
      showToast(`Order ${orderNumber} placed successfully.`);
      router.push(`/orders/${orderNumber}`);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] font-bold">
          Secure Checkout
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-[#102D25]">Complete Your Order</h1>

        {/* Accessible Progress Stepper */}
        <nav aria-label="Checkout progress" className="mt-6">
          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { id: 1, label: "1. Customer Info" },
              { id: 2, label: "2. Delivery Details" },
              { id: 3, label: "3. Order Review" },
              { id: 4, label: "4. Confirm Order" },
            ].map((s) => {
              const isCurrent = step === s.id;
              const isDone = step > s.id;
              return (
                <li
                  key={s.id}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`rounded-sm border px-4 py-3 text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors ${
                    isCurrent
                      ? "bg-[#173F32] text-[#FAF8F1] border-[#173F32]"
                      : isDone
                      ? "bg-[#EDE6D8] text-[#102D25] border-[#C5A46D]/40"
                      : "bg-white text-[#242822]/55 border-[#EDE6D8]"
                  }`}
                >
                  {isDone && <CheckCircle2 className="w-4 h-4 text-[#173F32] shrink-0" aria-hidden="true" />}
                  <span>{s.label}</span>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      {checkoutError && (
        <div
          role="alert"
          className="mb-6 rounded-sm border border-[#9E2A2B]/35 bg-[#9E2A2B]/10 px-5 py-4 text-sm text-[#7F1D1D]"
        >
          {checkoutError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8">
          <form
            onSubmit={handlePlaceOrderAndPay}
            className="rounded-md bg-white border border-[#C5A46D]/30 p-6 sm:p-10 shadow-xs space-y-6"
          >
            {/* STEP 1: Customer Information */}
            {step === 1 && (
              <div className="space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                  Step 1: Customer Information
                </h2>
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1.5">
                    Full Name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="chk-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="chk-email" className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1.5">
                    Account Email
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    readOnly
                    value={user.email}
                    className="w-full min-h-12 rounded-sm border border-[#EDE6D8] bg-[#EDE6D8]/50 px-4 text-sm text-[#242822]/80"
                  />
                </div>

                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1.5">
                    Phone Number (Kenya) <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="chk-phone"
                    name="tel"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);

                    }}
                    placeholder="0712 345 678 or 254712345678"
                    className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!customerName.trim() || !customerPhone.trim()) {
                        setCheckoutError("Please enter both your full name and phone number.");
                        return;
                      }
                      setCheckoutError(null);
                      setStep(2);
                    }}
                    className="min-h-12 inline-flex items-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-[0.14em] px-8 py-3 cursor-pointer"
                  >
                    <span>Continue to Delivery</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Delivery Information */}
            {step === 2 && (
              <div className="space-y-5">
                <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                  Step 2: Delivery Information
                </h2>

                {savedAddresses.length > 0 && (
                  <div className="p-4 rounded-sm bg-[#FAF8F1] border border-[#C5A46D]/30 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#173F32]">
                      Saved Delivery Addresses
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setCounty(addr.county);
                            setTown(addr.town);
                            setEstateArea(addr.estateArea);
                            setDeliveryInstructions(addr.instructions || "");
                          }}
                          className="rounded-xs border border-[#C5A46D]/40 bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#EDE6D8] cursor-pointer"
                        >
                          {addr.label}: {addr.town}, {addr.county}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="chk-county" className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1.5">
                      County <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id="chk-county"
                      name="county"
                      required
                      autoComplete="address-level1"
                      value={county}
                      onChange={(e) => {
                        const c = e.target.value;
                        setCounty(c);
                        if (c !== "Nairobi" && deliveryMethod === "nairobi_dispatch") {
                          setDeliveryMethod("upcountry_courier");
                        } else if (c === "Nairobi" && deliveryMethod === "upcountry_courier") {
                          setDeliveryMethod("nairobi_dispatch");
                        }
                      }}
                      className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm"
                    >
                      {KENYAN_COUNTIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="chk-town" className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1.5">
                      Town / City <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="chk-town"
                      name="town"
                      type="text"
                      required
                      autoComplete="address-level2"
                      value={town}
                      onChange={(e) => setTown(e.target.value)}
                      placeholder="e.g. Westlands, Kilimani, Thika"
                      className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="chk-estate" className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1.5">
                    Estate / Area <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="chk-estate"
                    name="estateArea"
                    type="text"
                    required
                    autoComplete="address-line1"
                    value={estateArea}
                    onChange={(e) => setEstateArea(e.target.value)}
                    placeholder="Street, estate, or court name"
                    className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-4 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="chk-instructions" className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1.5">
                    Building or Delivery Instructions
                  </label>
                  <textarea
                    id="chk-instructions"
                    name="deliveryInstructions"
                    rows={2}
                    autoComplete="street-address"
                    value={deliveryInstructions}
                    onChange={(e) => setDeliveryInstructions(e.target.value)}
                    placeholder="Apartment floor, gate code, or landmark"
                    className="w-full rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] p-3.5 text-sm"
                  />
                </div>

                <fieldset className="space-y-2.5">
                  <legend className="text-xs font-bold uppercase tracking-wider text-[#102D25] mb-2">
                    Preferred Delivery Method
                  </legend>
                  {DELIVERY_METHODS.map((m) => (
                    <label
                      key={m.id}
                      className={`flex items-start gap-3 rounded-sm border p-4 cursor-pointer transition-colors ${
                        deliveryMethod === m.id
                          ? "border-[#173F32] bg-[#FAF8F1]"
                          : "border-[#EDE6D8] bg-white"
                      }`}
                    >
                      <input
                        type="radio"
                        name="deliveryMethod"
                        value={m.id}
                        checked={deliveryMethod === m.id}
                        onChange={() => setDeliveryMethod(m.id)}
                        className="mt-1 accent-[#173F32]"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-[#102D25]">{m.label}</p>
                        <p className="text-xs text-[#242822]/70">{m.description}</p>
                      </div>
                    </label>
                  ))}
                </fieldset>

                <div className="flex items-center gap-3 pt-1">
                  <input
                    id="chk-save-addr"
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="w-4 h-4 accent-[#173F32]"
                  />
                  <label htmlFor="chk-save-addr" className="text-sm text-[#242822]">
                    Save this delivery address to my account
                  </label>
                  {saveAddress && (
                    <input
                      type="text"
                      aria-label="Address label"
                      value={addressLabel}
                      onChange={(e) => setAddressLabel(e.target.value)}
                      className="rounded-xs border border-[#C5A46D]/40 px-2.5 py-1 text-xs w-28"
                    />
                  )}
                </div>

                <div className="pt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-11 inline-flex items-center gap-1.5 rounded-sm border border-[#173F32]/30 px-6 text-xs font-bold uppercase tracking-wider text-[#102D25] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!town.trim() || !estateArea.trim()) {
                        setCheckoutError("Please enter your town and estate/area.");
                        return;
                      }
                      setCheckoutError(null);
                      setStep(3);
                    }}
                    className="min-h-12 inline-flex items-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-[0.14em] px-8 py-3 cursor-pointer"
                  >
                    <span>Review Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Order Review */}
            {step === 3 && (
              <div className="space-y-6">
                <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                  Step 3: Review Your Order
                </h2>

                <div className="rounded-sm bg-[#FAF8F1] border border-[#EDE6D8] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#C5A46D] font-bold">Customer</p>
                    <p className="font-semibold text-[#102D25] mt-1">{customerName}</p>
                    <p className="text-[#242822]/75">{user.email}</p>
                    <p className="text-[#242822]/75">{customerPhone}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#C5A46D] font-bold">Delivery</p>
                    <p className="font-semibold text-[#102D25] mt-1">
                      {estateArea}, {town}
                    </p>
                    <p className="text-[#242822]/75">{county} County</p>
                    {deliveryInstructions && (
                      <p className="text-xs text-[#242822]/65 mt-1">{deliveryInstructions}</p>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#EDE6D8]">
                  {items.map((item) => (
                    <div key={item.variationId} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-12 h-12 rounded-xs object-cover"
                        />
                        <div>
                          <p className="font-semibold text-sm text-[#102D25]">
                            {item.productName} ({item.weightLabel})
                          </p>
                          <p className="text-xs text-[#242822]/65">
                            Qty: {item.quantity} × {formatKES(item.unitPriceKes)}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-sm text-[#102D25] tabular-nums">
                        {formatKES(item.unitPriceKes * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-11 inline-flex items-center gap-1.5 rounded-sm border border-[#173F32]/30 px-6 text-xs font-bold uppercase tracking-wider text-[#102D25] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="min-h-12 inline-flex items-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] text-xs font-bold uppercase tracking-[0.14em] px-8 py-3 cursor-pointer"
                  >
                    <span>Continue to Confirmation</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Manual order confirmation */}
            {step === 4 && (
              <div className="space-y-6">
                <h2 className="font-serif text-2xl font-semibold text-[#102D25]">Step 4: Confirm Order</h2>
                <div className="rounded-sm border border-[#173F32] bg-[#FAF8F1] p-5"><p className="font-semibold text-sm text-[#102D25]">Pay on Delivery / Direct Coordination</p><p className="mt-1 text-xs text-[#242822]/75">Place your order and our dispatch team will coordinate delivery and settlement directly.</p></div>
                <div className="rounded-sm bg-[#EDE6D8]/60 p-4 flex items-center gap-3 text-xs text-[#102D25]"><ShieldCheck className="w-5 h-5 text-[#173F32] shrink-0" aria-hidden="true" /><span>Item prices, pack weights, and delivery fees are recalculated and verified when you place the order.</span></div>
                <div className="pt-3 flex items-center justify-between gap-3"><button type="button" onClick={() => setStep(3)} className="min-h-11 rounded-sm border border-[#173F32]/30 px-6 text-xs font-bold">Back</button><button type="submit" disabled={submitting} className="min-h-12 rounded-sm bg-[#173F32] text-white font-bold px-8 py-3 disabled:opacity-60">{submitting ? "Confirming Order..." : "Place Order"}</button></div>
              </div>
            )}

          </form>
        </div>

        {/* Order Totals Panel */}
        <aside className="lg:col-span-4 rounded-md bg-white border border-[#C5A46D]/30 p-6 sm:p-8 space-y-5 sticky top-24">
          <div className="flex items-center justify-between pb-4 border-b border-[#EDE6D8]">
            <h2 className="font-serif text-2xl font-semibold text-[#102D25]">Summary</h2>
            <Truck className="w-5 h-5 text-[#C5A46D]" aria-hidden="true" />
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#242822]/75">Items Subtotal</span>
              <span className="font-semibold tabular-nums">{formatKES(subtotalKes)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#242822]/75">Delivery ({county})</span>
              <span className="font-semibold tabular-nums">
                {deliveryFeeKes === 0 ? "Complimentary" : formatKES(deliveryFeeKes)}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EDE6D8] flex justify-between items-baseline">
            <span className="text-xs font-bold uppercase tracking-wider text-[#102D25]">
              Total Payable
            </span>
            <span className="font-serif text-3xl font-semibold text-[#102D25] tabular-nums">
              {formatKES(totalKes)}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
