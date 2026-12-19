export const STORE_POLICIES = {
  delivery: {
    pricingSource: "city_delivery_rates",
    fallbackCharge: 250,
    customerMessage: "Delivery charges are calculated by delivery city and shown at checkout.",
    timingMessage: "No delivery-time estimate is currently published. Please contact customer support for current timing.",
  },
  returns: {
    requestWindowDays: 7,
    condition: "Items must be unworn, unused and returned with their original tags attached.",
    exchangeAvailability: "Size exchanges depend on stock availability and are not confirmed until reviewed by the team.",
    shippingAndRefunds: "Refund method, return shipping arrangements and any applicable delivery costs are confirmed after the request is reviewed.",
  },
  payments: {
    cashOnDelivery: true,
    digitalMethodsMessage: "Digital transfer methods appear only after their account details are configured in Admin Settings.",
  },
} as const;

export type StorePaymentMethod = "cod" | "jazzcash" | "easypaisa" | "bank_transfer";

export function getConfiguredPaymentMethods(settings: {
  jazzcash_number?: string | null;
  easypaisa_number?: string | null;
  bank_name?: string | null;
  bank_account_title?: string | null;
  bank_iban?: string | null;
}): StorePaymentMethod[] {
  const methods: StorePaymentMethod[] = ["cod"];
  if (settings.jazzcash_number?.trim()) methods.push("jazzcash");
  if (settings.easypaisa_number?.trim()) methods.push("easypaisa");
  if (settings.bank_name?.trim() && settings.bank_account_title?.trim() && settings.bank_iban?.trim()) methods.push("bank_transfer");
  return methods;
}
