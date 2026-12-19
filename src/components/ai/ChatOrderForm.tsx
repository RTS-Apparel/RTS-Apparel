import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Trash2, ShoppingBag, LoaderCircle } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useDataStore } from "../../store/dataStore";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import type { PaymentMethod, Product } from "../../types";
import { getConfiguredPaymentMethods } from "../../lib/storePolicies";

interface DraftItem { productId: string; quantity: number; size: string; color: string; }
interface Props { onClose: () => void; onOrderPlaced: (orderNumber: string) => void; }

const inputClass = "w-full rounded-lg border border-[#D8D8D8] bg-white px-3 py-2.5 text-sm text-[#202020] outline-none focus:border-[#E63946]";
const labelClass = "mb-1 block text-xs font-semibold text-[#444444]";

export const ChatOrderForm: React.FC<Props> = ({ onClose, onOrderPlaced }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const products = useDataStore((s) => s.products);
  const deliveryRates = useDataStore((s) => s.deliveryRates).filter((rate) => rate.is_active);
  const siteSettings = useDataStore((s) => s.siteSettings);
  const configuredPaymentMethods = getConfiguredPaymentMethods(siteSettings);
  const [customerName, setCustomerName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [transactionId, setTransactionId] = useState("");
  const [note, setNote] = useState("");
  const [items, setItems] = useState<DraftItem[]>([{ productId: "", quantity: 1, size: "", color: "" }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const availableProducts = useMemo(
    () => products.filter((product) => product.is_active && product.stock > 0),
    [products]
  );

  const updateItem = (index: number, patch: Partial<DraftItem>) => {
    setItems((current) => current.map((item, i) => i === index ? { ...item, ...patch } : item));
  };

  const chooseProduct = (index: number, productId: string) => {
    const product = availableProducts.find((item) => item.id === productId);
    updateItem(index, {
      productId,
      size: product?.sizes?.[0] || "",
      color: product?.colors?.[0] || "",
      quantity: 1,
    });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!user) {
      setError("Please sign in to your account before placing an order.");
      return;
    }
    if (!isSupabaseConfigured) {
      setError("The secure order service is not configured. Please contact store support.");
      return;
    }
    if (!customerName.trim() || !phone.trim() || !city.trim() || !address.trim()) {
      setError("Name, phone, city and complete delivery address are required.");
      return;
    }
    if (items.length < 1 || items.some((item) => !item.productId || item.quantity < 1 || item.quantity > 10)) {
      setError("Select a product for every line. Quantity must be between 1 and 10.");
      return;
    }
    if (paymentMethod !== "cod" && !transactionId.trim()) {
      setError("Enter the transaction or reference number for the digital payment.");
      return;
    }

    setBusy(true);
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Your session has expired. Please sign in again.");
      const { data, error: orderError } = await supabase.rpc("place_customer_order", {
        p_order: {
          customer_name: customerName.trim(),
          customer_phone: phone.trim(),
          delivery_city: city.trim(),
          delivery_address: address.trim(),
          payment_method: paymentMethod,
          transaction_id: transactionId.trim() || null,
          referral_code: null,
          notes: note.trim() || "Placed with ARTS APPAREL AI Fashion Assistant",
          items: items.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
          })),
        },
      });
      if (orderError) throw orderError;
      if (!data?.order?.id) throw new Error("The database did not return an order confirmation.");
      onOrderPlaced(data.order.order_number || data.order.id);
      navigate(`/order-confirmation/${data.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The order could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="my-3 rounded-xl border border-[#E8B7BB] bg-white p-3 shadow-sm sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#222222]"><ShoppingBag size={17} className="text-[#E63946]" /> ARTS APPAREL Quick Order</div>
        <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-xs text-[#666] hover:bg-gray-100">Close</button>
      </div>
      {!user ? (
        <div className="space-y-3 text-sm text-[#444]">
          <p>Please sign in to save the order to your account and order history.</p>
          <Link to="/login" className="inline-flex rounded-lg bg-[#E63946] px-4 py-2.5 font-semibold text-white">Sign in to continue</Link>
        </div>
      ) : availableProducts.length === 0 ? (
        <p className="text-sm text-[#666]">No active products are currently available to order.</p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label><span className={labelClass}>Customer name</span><input className={inputClass} value={customerName} onChange={(e) => setCustomerName(e.target.value)} required maxLength={120} /></label>
            <label><span className={labelClass}>Phone number</span><input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={30} inputMode="tel" /></label>
          </div>

          <div className="space-y-2">
            {items.map((item, index) => {
              const product = availableProducts.find((p) => p.id === item.productId);
              return (
                <div key={index} className="rounded-lg border border-[#E8E8E8] bg-[#FAFAFA] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#444]">Product {index + 1}</span>
                    {items.length > 1 && <button type="button" onClick={() => setItems((current) => current.filter((_, i) => i !== index))} aria-label="Remove product" className="rounded p-1 text-[#C1121F]"><Trash2 size={15} /></button>}
                  </div>
                  <label className="block"><span className={labelClass}>Choose product</span>
                    <select className={inputClass} value={item.productId} onChange={(e) => chooseProduct(index, e.target.value)} required>
                      <option value="">Select from ARTS APPAREL catalogue</option>
                      {availableProducts.map((p: Product) => <option key={p.id} value={p.id}>{p.name_en} · PKR {Number(p.price).toLocaleString("en-PK")} · In stock</option>)}
                    </select>
                  </label>
                  {product && (
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <label><span className={labelClass}>Size</span>
                        <select className={inputClass} value={item.size} onChange={(e) => updateItem(index, { size: e.target.value })}>
                          <option value="">Not specified</option>{product.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </label>
                      <label><span className={labelClass}>Colour</span>
                        <select className={inputClass} value={item.color} onChange={(e) => updateItem(index, { color: e.target.value })}>
                          <option value="">Not specified</option>{product.colors.map((color) => <option key={color} value={color}>{color}</option>)}
                        </select>
                      </label>
                      <label><span className={labelClass}>Quantity</span>
                        <input className={inputClass} type="number" min={1} max={Math.min(10, product.stock)} value={item.quantity} onChange={(e) => updateItem(index, { quantity: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })} />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
            {items.length < 20 && <button type="button" onClick={() => setItems((current) => [...current, { productId: "", quantity: 1, size: "", color: "" }])} className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[#D7A0A5] px-3 py-2 text-xs font-semibold text-[#B4232E]"><Plus size={14} /> Add another product</button>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label><span className={labelClass}>Delivery city</span>
              <input className={inputClass} list="arts-order-cities" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Enter your city" required maxLength={100} />
              <datalist id="arts-order-cities">{deliveryRates.map((rate) => <option key={rate.id} value={rate.city_name} />)}</datalist>
            </label>
            <label><span className={labelClass}>Payment method</span>
              <select className={inputClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                <option value="cod">Cash on Delivery</option>
                {configuredPaymentMethods.includes("jazzcash") && <option value="jazzcash">JazzCash</option>}
                {configuredPaymentMethods.includes("easypaisa") && <option value="easypaisa">EasyPaisa</option>}
                {configuredPaymentMethods.includes("bank_transfer") && <option value="bank_transfer">Bank Transfer</option>}
              </select>
            </label>
          </div>
          {paymentMethod !== "cod" && <div className={inputClass + " space-y-1"}>
            {paymentMethod === "jazzcash" && <p>JazzCash: <strong>{siteSettings.jazzcash_number}</strong> · Account title: {siteSettings.bank_account_title}</p>}
            {paymentMethod === "easypaisa" && <p>EasyPaisa: <strong>{siteSettings.easypaisa_number}</strong> · Account title: {siteSettings.bank_account_title}</p>}
            {paymentMethod === "bank_transfer" && <p>Bank: <strong>{siteSettings.bank_name}</strong> · Title: {siteSettings.bank_account_title} · IBAN: <strong>{siteSettings.bank_iban}</strong></p>}
          </div>}
          <label className="block"><span className={labelClass}>Complete delivery address</span><textarea className={inputClass} rows={2} value={address} onChange={(e) => setAddress(e.target.value)} required maxLength={1000} placeholder="House number, street, area..." /></label>
          {paymentMethod !== "cod" && <label className="block"><span className={labelClass}>Transaction / reference number</span><input className={inputClass} value={transactionId} onChange={(e) => setTransactionId(e.target.value)} required /></label>}
          <label className="block"><span className={labelClass}>Extra note (optional)</span><textarea className={inputClass} rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Any delivery or outfit note..." /></label>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}
          <p className="text-[11px] leading-relaxed text-[#777]">Review the product, size, colour and address before confirming. The database verifies the final price, stock and delivery charge.</p>
          <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E63946] px-4 py-3 text-sm font-bold text-white hover:bg-[#C1121F] disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? <><LoaderCircle size={17} className="animate-spin" /> Saving order...</> : "Confirm and place order"}
          </button>
        </form>
      )}
    </div>
  );
};

export default ChatOrderForm;
