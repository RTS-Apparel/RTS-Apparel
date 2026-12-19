import test from "node:test";
import assert from "node:assert/strict";
import {
  formatPKR,
  getEffectiveDiscountPercent,
  calculateDiscountedPrice,
  calculateOrderTotals,
  generateReferralCode,
  formatOrderNumber,
  isUrduText,
  slugify,
} from "./utils";

test("discount priority uses product discount first, then category discount", () => {
  assert.equal(
    getEffectiveDiscountPercent({ discount_percent: 20 }, { discount_percent: 10 }),
    20
  );
  assert.equal(
    getEffectiveDiscountPercent({ discount_percent: 0 }, { discount_percent: 15 }),
    15
  );
  assert.equal(
    getEffectiveDiscountPercent({ discount_percent: 0 }, { discount_percent: 0 }),
    0
  );
});

test("calculateDiscountedPrice computes accurate PKR price", () => {
  assert.equal(calculateDiscountedPrice(3200, 20), 2560);
  assert.equal(calculateDiscountedPrice(5000, 0), 5000);
});

test("calculateOrderTotals computes subtotal, discount amount, and delivery charge", () => {
  const totals = calculateOrderTotals(
    [
      { price: 5000, discountPercent: 20, quantity: 2 }, // orig 10000, disc 8000
      { price: 3000, discountPercent: 0, quantity: 1 }, // orig 3000, disc 3000
    ],
    250
  );
  assert.equal(totals.originalSubtotal, 13000);
  assert.equal(totals.subtotal, 11000);
  assert.equal(totals.discountAmount, 2000);
  assert.equal(totals.deliveryCharge, 250);
  assert.equal(totals.totalAmount, 11250);
});

test("generateReferralCode and formatOrderNumber follow ARTS APPAREL conventions", () => {
  assert.equal(generateReferralCode("Ali Raza", "123"), "ARTS-ALIR123");
  assert.equal(formatOrderNumber(42, 2026), "ARTS-2026-0042");
});

test("formatPKR, isUrduText, and slugify work accurately", () => {
  assert.equal(formatPKR(4500), "Rs. 4,500");
  assert.equal(isUrduText("کرتہ شلوار"), true);
  assert.equal(isUrduText("Kurta Shalwar"), false);
  assert.equal(slugify("Kurta Shalwar Collection"), "kurta-shalwar-collection");
});

test("discount percentages are clamped to the supported range", () => {
  assert.equal(getEffectiveDiscountPercent({ discount_percent: 140 }), 95);
  assert.equal(getEffectiveDiscountPercent({ discount_percent: -20 }, { discount_percent: 120 }), 95);
  assert.equal(getEffectiveDiscountPercent({ discount_percent: -20 }, { discount_percent: -5 }), 0);
});

test("discounted prices never become negative and cap extreme discounts", () => {
  assert.equal(calculateDiscountedPrice(-500, 30), 0);
  assert.equal(calculateDiscountedPrice(1000, 150), 50);
  assert.equal(calculateDiscountedPrice(1000, -10), 1000);
});

test("order totals handle empty carts and negative delivery charges safely", () => {
  assert.deepEqual(calculateOrderTotals([], -500), {
    originalSubtotal: 0,
    subtotal: 0,
    discountAmount: 0,
    deliveryCharge: 0,
    totalAmount: 0,
  });
});

test("order totals normalize invalid quantities and prices", () => {
  const totals = calculateOrderTotals(
    [
      { price: -100, discountPercent: 20, quantity: 0 },
      { price: 1250, discountPercent: 10, quantity: 2.9 },
    ],
    0
  );
  assert.equal(totals.originalSubtotal, 2500);
  assert.equal(totals.subtotal, 2250);
  assert.equal(totals.discountAmount, 250);
  assert.equal(totals.totalAmount, 2250);
});

test("referral codes and order numbers handle fallback inputs", () => {
  assert.match(generateReferralCode("", "invalid"), /^ARTS-AGEN\d{3}$/);
  assert.equal(formatOrderNumber(0, 2026), "ARTS-2026-0001");
  assert.equal(slugify("   "), "");
});
