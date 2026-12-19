import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  MapPin,
  CreditCard,
  CheckCircle2,
  ClipboardCheck,
  Banknote,
  Smartphone,
  Building2,
  PackageCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import { useCart } from "../hooks/useCart";
import { useCartStore } from "../store/cartStore";
import { useAuth } from "../hooks/useAuth";
import { useDataStore } from "../store/dataStore";
import { PaymentMethod, Order, OrderItem } from "../types";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { calculateDiscountedPrice, formatPKR } from "../lib/utils";
import { CUSTOMER_TRANSLATIONS, getProductName } from "../lib/i18n";
import { pageVariants, buttonHover, buttonTap } from "../lib/animations";
import { PageHeading } from "../components/layout/PageHeading";
import { STORE_POLICIES, getConfiguredPaymentMethods } from "../lib/storePolicies";

const PAKISTAN_CITIES = [
  "Abbottabad", "Ahmedpur East", "Ali Pur", "Arifwala", "Attock", "Badin",
  "Bahawalnagar", "Bahawalpur", "Bannu", "Bhakkar", "Bhalwal", "Burewala",
  "Chakwal", "Chichawatni", "Chiniot", "Chishtian", "Dadu", "Daska",
  "Dera Ghazi Khan", "Dera Ismail Khan", "Dina", "Faisalabad", "Ghotki",
  "Gojra", "Gujranwala", "Gujrat", "Hafizabad", "Haripur", "Hasilpur",
  "Hub", "Hyderabad", "Islamabad", "Jacobabad", "Jaranwala", "Jhang",
  "Jhelum", "Kamalia", "Kamoke", "Karachi", "Kasur", "Khairpur",
  "Khanewal", "Kharian", "Khushab", "Kohat", "Kot Addu", "Lahore",
  "Larkana", "Layyah", "Lodhran", "Mandi Bahauddin", "Mansehra", "Mardan",
  "Mian Channu", "Mianwali", "Mirpur Khas", "Multan", "Muridke", "Muzaffargarh",
  "Nankana Sahib", "Nawabshah", "Okara", "Pakpattan", "Peshawar", "Rahim Yar Khan",
  "Rawalpindi", "Sadiqabad", "Sahiwal", "Sargodha", "Shahdadkot", "Shakargarh",
  "Sheikhupura", "Shikarpur", "Sialkot", "Sukkur", "Swabi", "Tando Adam",
  "Tando Allahyar", "Taxila", "Thatta", "Timergara", "Toba Tek Singh",
  "Umerkot", "Vehari", "Wah Cantt", "Wazirabad", "Zhob"
] as const;

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    enrichedItems,
    totals,
    clearCart,
  } = useCart();

  const selectedCity = useCartStore((s) => s.selectedCity);
  const setSelectedCity = useCartStore((s) => s.setSelectedCity);

  const allDeliveryRates = useDataStore((s) => s.deliveryRates);
  const siteSettings = useDataStore((s) => s.siteSettings);
  const placeOrder = useDataStore((s) => s.placeOrder);
  const language = useDataStore((s) => s.language);
  const t = CUSTOMER_TRANSLATIONS[language];

  const deliveryRates = allDeliveryRates.filter((r) => r.is_active);
  const configuredPaymentMethods = getConfiguredPaymentMethods(siteSettings);

  const [customerName, setCustomerName] = useState(user?.full_name || "");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [otherCity, setOtherCity] = useState("");
  const [citySearch, setCitySearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [paymentReference, setPaymentReference] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOtherCity = selectedCity === "Other";
  const finalDeliveryCity = isOtherCity ? otherCity.trim() : selectedCity;
  const selectedCityRate =
    deliveryRates.find((r) => r.city_name === selectedCity)?.charge ?? STORE_POLICIES.delivery.fallbackCharge;
  const grandTotal = totals.subtotal + selectedCityRate;

  if (enrichedItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-serif-display font-bold text-[#1A1A1A]">
          {t.emptyBagTitle}
        </h1>
        <Link
          to="/products/all"
          className="btn-primary-futuristic inline-block px-6 py-3 rounded-[6px] bg-[#E63946] text-[#FFFFFF] font-semibold text-sm hover:bg-[#C1121F]"
        >
          {t.browseCollections}
        </Link>
      </div>
    );
  }

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      setError("Please complete your full name, phone number, and street address.");
      return;
    }

    if (!finalDeliveryCity) {
      setError("Please select a city or enter your city name.");
      return;
    }

    if (paymentMethod !== "cod" && !paymentReference.trim()) {
      setError("Please provide the Transaction ID / Reference Number for your digital transfer.");
      return;
    }

    if (!isSupabaseConfigured) {
      setError("Secure order service is not configured. Please contact support.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        throw new Error("Please sign in to your account before placing an order.");
      }

      const { data, error: orderError } = await supabase.rpc("place_customer_order", {
        p_order: {
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          delivery_city: finalDeliveryCity,
          delivery_address: deliveryAddress.trim(),
          payment_method: paymentMethod,
          transaction_id: paymentReference.trim() || null,
          referral_code: null,
          notes: notes.trim() || null,
          items: enrichedItems.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
          })),
        },
      });

      if (orderError) throw orderError;
      if (!data?.order?.id) throw new Error("The order was not confirmed by the database.");

      const savedItems: OrderItem[] = (data.items || []).map((item: any) => ({
        id: item.id,
        order_id: item.order_id,
        product_id: item.product_id || "",
        product_name_en: item.product_name_en,
        name_en: item.product_name_en,
        product_image: item.product_image || "",
        image: item.product_image || "",
        quantity: Number(item.quantity),
        size: item.size || "",
        color: item.color || "",
        unit_price: Number(item.unit_price),
        final_unit_price: Number(item.unit_price),
        original_price: Number(item.original_price),
        discount_percent: Number(item.original_price) > 0
          ? Math.round((1 - Number(item.unit_price) / Number(item.original_price)) * 100)
          : 0,
      }));

      const row = data.order;
      const savedOrder: Order = {
        id: row.id,
        order_number: row.order_number,
        customer_id: row.customer_id,
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        agent_id: row.agent_id,
        referral_code: row.referral_code,
        status: row.status,
        payment_method: row.payment_method,
        payment_status: row.payment_status,
        transaction_id: row.transaction_id,
        subtotal: Number(row.subtotal),
        delivery_charge: Number(row.delivery_charge),
        discount_amount: Number(row.discount_amount),
        total_amount: Number(row.total_amount),
        delivery_city: row.delivery_city,
        delivery_address: row.delivery_address,
        notes: row.customer_note || notes.trim() || null,
        admin_note: row.admin_note,
        created_at: row.created_at,
        updated_at: row.updated_at,
        items: savedItems,
      };

      useDataStore.setState((state) => ({
        orders: [savedOrder, ...state.orders.filter((order) => order.id !== savedOrder.id)],
        orderItems: [...savedItems, ...state.orderItems.filter((item) => item.order_id !== savedOrder.id)],
      }));

      clearCart();
      navigate(`/order-confirmation/${savedOrder.id}`);
    } catch (submitError) {
      console.error("Supabase order creation failed:", submitError);
      setError(submitError instanceof Error ? submitError.message : "Order could not be saved. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="max-w-7xl mx-auto px-3 sm:px-4 md:px-8 py-5 sm:py-10 space-y-6 sm:space-y-8"
    >
      <PageHeading
        title={t.checkout}
        subtitle="ARTS APPAREL Secure Checkout · Nationwide Delivery"
        breadcrumbs={[
          { label: t.home, href: "/" },
          { label: t.shoppingBag, href: "/cart" },
          { label: t.checkout },
        ]}
      />

      <form
        onSubmit={handleSubmitOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          {error && (
            <div className="animate-error-shake p-4 rounded-xl bg-[#F8D7DA] border border-[#E63946] text-xs text-[#E63946] font-semibold">
              {error}
            </div>
          )}

          {/* Step 1: Delivery Address & City */}
          <div className="rounded-xl bg-[#FFFFFF] border border-[#E0E0E0] p-4 sm:p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A1A1A]">
              <MapPin size={20} className="text-[#E63946]" />
              <h2>{t.deliveryDestination}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="cust-name"
                  className="text-xs font-medium text-[#1A1A1A]"
                >
                  {t.recipientName}
                </label>
                <input
                  id="cust-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-sm text-[#1A1A1A] focus:border-2 focus:border-[#E63946] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cust-phone"
                  className="text-xs font-medium text-[#1A1A1A]"
                >
                  {t.mobileNumber}
                </label>
                <input
                  id="cust-phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. 03XX-XXXXXXX"
                  className="w-full h-11 px-3.5 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-sm font-mono text-[#1A1A1A] placeholder:text-[#999999] focus:border-2 focus:border-[#E63946] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cust-city-search"
                className="text-xs font-medium text-[#1A1A1A]"
              >
                Search City
              </label>
              <input
                id="cust-city-search"
                type="search"
                autoComplete="address-level2"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Type city name to find it..."
                autoComplete="off"
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-sm text-[#1A1A1A] placeholder:text-[#999999] focus:border-2 focus:border-[#E63946] focus:outline-none"
              />
              <label
                htmlFor="cust-city"
                className="text-xs font-medium text-[#1A1A1A] block pt-1"
              >
                {t.selectDeliveryCity}
              </label>
              <select
                id="cust-city"
                required
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full h-11 px-3.5 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-sm text-[#1A1A1A] focus:border-2 focus:border-[#E63946] focus:outline-none"
              >
                <option value="" disabled>Select your city</option>
                {PAKISTAN_CITIES.filter((city) =>
                  city.toLowerCase().includes(citySearch.trim().toLowerCase())
                ).map((city) => (
                  <option key={city} value={city}>
                    {city} — {selectedCityRate === 0 ? "No delivery charge" : formatPKR(selectedCityRate)}
                  </option>
                ))}
                <option value="Other">
                  {citySearch.trim() && !PAKISTAN_CITIES.some((city) =>
                    city.toLowerCase() === citySearch.trim().toLowerCase()
                  )
                    ? `Use "${citySearch.trim()}" — ${formatPKR(250)}`
                    : `Other City — ${formatPKR(250)}`}
                </option>
              </select>
              {citySearch.trim() && !PAKISTAN_CITIES.some((city) =>
                city.toLowerCase().includes(citySearch.trim().toLowerCase())
              ) && (
                <p className="text-[11px] text-[#666666]">
                  City list mein nahi mili? "Other City" select karke apne shehar ka naam enter karein.
                </p>
              )}
            </div>

            {isOtherCity && (
              <div className="space-y-1.5">
                <label
                  htmlFor="cust-other-city"
                  className="text-xs font-medium text-[#1A1A1A]"
                >
                  Enter Your City
                </label>
                <input
                  id="cust-other-city"
                  type="text"
                  autoComplete="address-level2"
                  required
                  value={otherCity}
                  onChange={(e) => setOtherCity(e.target.value)}
                  placeholder="Enter your city name"
                  className="w-full h-11 px-3.5 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-sm text-[#1A1A1A] focus:border-2 focus:border-[#E63946] focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="cust-address"
                className="text-xs font-medium text-[#1A1A1A]"
              >
                {t.streetAddress}
              </label>
              <textarea
                id="cust-address"
                autoComplete="street-address"
                rows={2}
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full p-3.5 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-sm text-[#1A1A1A] focus:border-2 focus:border-[#E63946] focus:outline-none"
              />
            </div>
          </div>

          {/* Step 2: Pakistan Payment Methods */}
          <div className="rounded-xl bg-[#FFFFFF] border border-[#E0E0E0] p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1A1A1A]">
              <CreditCard size={20} className="text-[#E63946]" />
              <h2>{t.paymentMethodTitle}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: "cod",
                  title: t.codTitle,
                  sub: t.codSub,
                  icon: Banknote,
                },
                ...(configuredPaymentMethods.includes("jazzcash") ? [{
                  id: "jazzcash",
                  title: t.jazzcashTitle,
                  sub: `Account: ${siteSettings.jazzcash_number}`,
                  icon: Smartphone,
                }] : []),
                ...(configuredPaymentMethods.includes("easypaisa") ? [{
                  id: "easypaisa",
                  title: t.easypaisaTitle,
                  sub: `Account: ${siteSettings.easypaisa_number}`,
                  icon: Smartphone,
                }] : []),
                ...(configuredPaymentMethods.includes("bank_transfer") ? [{
                  id: "bank_transfer",
                  title: t.bankTransferTitle,
                  sub: siteSettings.bank_name,
                  icon: Building2,
                }] : []),
              ].map((method) => {
                const MethodIcon = method.icon;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id as PaymentMethod)}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      paymentMethod === method.id
                        ? "bg-[#F5F5F5] border-2 border-[#E63946]"
                        : "bg-[#FFFFFF] border-[#E0E0E0] hover:border-[#E63946]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#1A1A1A] inline-flex items-center gap-2">
                        <MethodIcon size={20} className="text-[#E63946]" />
                        <span>{method.title}</span>
                      </span>
                      {paymentMethod === method.id && (
                        <CheckCircle2 className="w-4 h-4 text-[#E63946]" />
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-[#666666] mt-1">
                      {method.sub}
                    </p>
                  </button>
                );
              })}
            </div>
            {configuredPaymentMethods.length === 1 && (
              <p className="rounded-lg bg-[#F5F5F5] px-3 py-2 text-[11px] text-[#666666]">
                {STORE_POLICIES.payments.digitalMethodsMessage}
              </p>
            )}

            {paymentMethod !== "cod" && (
              <div className="p-4 rounded-xl bg-[#F5F5F5] border border-[#E0E0E0] space-y-3 text-xs">
                {paymentMethod === "jazzcash" && (
                  <p className="text-[#1A1A1A]">
                    Send{" "}
                    <strong className="font-mono text-[#E63946]">
                      {formatPKR(grandTotal)}
                    </strong>{" "}
                    to JazzCash Number:{" "}
                    <strong className="font-mono">
                      {siteSettings.jazzcash_number}
                    </strong>{" "}
                    ({siteSettings.bank_account_title})
                  </p>
                )}
                {paymentMethod === "easypaisa" && (
                  <p className="text-[#1A1A1A]">
                    Send{" "}
                    <strong className="font-mono text-[#E63946]">
                      {formatPKR(grandTotal)}
                    </strong>{" "}
                    to EasyPaisa Number:{" "}
                    <strong className="font-mono">
                      {siteSettings.easypaisa_number}
                    </strong>{" "}
                    ({siteSettings.bank_account_title})
                  </p>
                )}
                {paymentMethod === "bank_transfer" && (
                  <div className="space-y-1 text-[#1A1A1A]">
                    <p>
                      Bank: <strong>{siteSettings.bank_name}</strong> · Title:{" "}
                      <strong>{siteSettings.bank_account_title}</strong>
                    </p>
                    <p className="font-mono text-[#E63946] font-semibold">
                      IBAN: {siteSettings.bank_iban}
                    </p>
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="trx-id"
                    className="text-xs font-medium text-[#1A1A1A] block"
                  >
                    {t.trxIdLabel}
                  </label>
                  <input
                    id="trx-id"
                    type="text"
                    autoComplete="off"
                    required
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="e.g. TID-992841102"
                    className="w-full h-10 px-3 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-xs font-mono text-[#1A1A1A] placeholder:text-[#999999] focus:border-2 focus:border-[#E63946] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Right Summary Column (Step 3 Order Review) */}
        <div className="lg:col-span-5 rounded-xl bg-[#FFFFFF] border border-[#E0E0E0] p-6 space-y-5 sticky top-28 shadow-sm">
          <div className="flex items-center gap-2">
            <ClipboardCheck size={20} className="text-[#E63946]" />
            <h2 className="text-lg font-serif-display font-semibold text-[#1A1A1A]">
              {t.orderReviewTitle}
            </h2>
          </div>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {enrichedItems.map((item) => {
              const unitFinal = calculateDiscountedPrice(
                item.product.price,
                item.effectiveDiscount
              );
              return (
                <div
                  key={`${item.product_id}-${item.size}-${item.color}`}
                  className="flex items-center justify-between gap-3 text-xs border-b border-[#E0E0E0] pb-2.5"
                >
                  <div>
                    <p className="font-semibold text-[#1A1A1A]">
                      {getProductName(item.product, language)}
                    </p>
                    <p className="text-[#666666]">
                      {item.size} · {item.color} × {item.quantity}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#E63946] tabular-nums">
                    {formatPKR(unitFinal * item.quantity)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 text-xs border-t border-[#E0E0E0] pt-4 font-mono tabular-nums">
            <div className="flex justify-between text-[#666666]">
              <span>{t.originalTotal}</span>
              <span>{formatPKR(totals.originalSubtotal)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-[#22C55E] font-semibold">
                <span>{t.discountsApplied}</span>
                <span>- {formatPKR(totals.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#1A1A1A] font-semibold">
              <span>{t.subtotal}</span>
              <span>{formatPKR(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#666666]">
              <span>
                {t.delivery} ({selectedCity})
              </span>
              <span>+ {formatPKR(selectedCityRate)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#1A1A1A] border-t border-[#E0E0E0] pt-3">
              <span>{t.totalPayable}</span>
              <span className="text-[#E63946]">{formatPKR(grandTotal)}</span>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="ord-notes" className="text-xs font-medium text-[#1A1A1A]">
              Special Tailoring / Delivery Notes (Optional)
            </label>
            <input
              id="ord-notes"
              type="text"
              autoComplete="off"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Call before delivery"
              className="w-full h-10 px-3 rounded-[6px] bg-[#FFFFFF] border border-[#E0E0E0] text-xs text-[#1A1A1A] placeholder:text-[#999999] focus:border-2 focus:border-[#E63946] focus:outline-none"
            />
          </div>

          <motion.button
            type="submit"
            disabled={isSubmitting}
            whileHover={isSubmitting ? undefined : buttonHover}
            whileTap={isSubmitting ? undefined : buttonTap}
            className="btn-primary-futuristic w-full h-12 rounded-[6px] bg-[#E63946] text-[#FFFFFF] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#C1121F] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            <PackageCheck size={16} className="text-[#FFFFFF]" />
            <span>
              {isSubmitting ? "Saving Order..." : `${t.placeOrder} — ${formatPKR(grandTotal)}`}
            </span>
          </motion.button>
        </div>
      </form>
    </motion.div>
  );
};

export default CheckoutPage;
