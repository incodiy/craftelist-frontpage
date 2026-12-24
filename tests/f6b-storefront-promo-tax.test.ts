import { describe, expect, it } from "vitest";
import { computeStorefrontCheckoutPreview } from "../src/lib/storefront-api";

describe("Phase 6 Task 6b — Storefront Checkout Promo & Tax Sync", () => {
  it("computes PERCENT promo + service charge + PB1 tax + delivery fee accurately", () => {
    const res = computeStorefrontCheckoutPreview({
      subtotal: 100_000,
      deliveryFee: 15_000,
      totalQty: 2,
      promo: {
        code: "HEMAT10",
        promo_type: "PERCENT",
        discount_value: "10",
        min_order_amount: "50000",
        remaining_quota: 50,
        valid_until: "2027-01-01T00:00:00Z",
      },
      taxEnabled: true,
      taxRatePct: 10,
      serviceChargePct: 5,
    });
    expect(res.discount).toBe(10_000);
    expect(res.serviceCharge).toBe(4_500);
    expect(res.tax).toBe(9_450);
    expect(res.total).toBe(118_950);
  });

  it("keeps tax at 0 when tenant is UMKM non-PKP default", () => {
    const res = computeStorefrontCheckoutPreview({
      subtotal: 80_000,
      deliveryFee: 0,
      totalQty: 2,
      promo: {
        code: "HAMPERSDUO",
        promo_type: "BUNDLE",
        discount_value: "12000",
        min_order_amount: "80000",
        remaining_quota: 10,
        valid_until: "2027-01-01T00:00:00Z",
      },
      taxEnabled: false,
      taxRatePct: 10,
      serviceChargePct: 0,
    });
    expect(res.discount).toBe(12_000);
    expect(res.tax).toBe(0);
    expect(res.total).toBe(68_000);
  });
});
