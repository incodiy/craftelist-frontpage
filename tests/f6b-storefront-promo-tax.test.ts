import { describe, expect, it } from "vitest";
import { computeStorefrontCheckoutPreview } from "../src/lib/storefront-api";
import {
  evaluateCheckoutPromoFeedback,
  validateCheckoutSubmission,
} from "../src/features/storefront/checkout/checkoutUtils";
import { parseScale4 } from "../src/lib/money";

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

  it("validates checkout promo feedback for unknown code, min spend, and explicit bundle SKUs", () => {
    const bundlePromo = {
      code: "HAMPERSDUO",
      promo_type: "BUNDLE" as const,
      discount_value: "12000",
      min_order_amount: "80000",
      remaining_quota: 10,
      valid_until: "2027-12-31T00:00:00Z",
      bundle_items: [
        {
          product_variant_id: "var-bcg",
          sku_code: "BCG-REG",
          product_name: "Brownies Citra",
          variant_name: "Reguler",
          required_qty: "1",
        },
        {
          product_variant_id: "var-rsk",
          sku_code: "RSK-06",
          product_name: "Roti Sobek",
          variant_name: "Isi 6",
          required_qty: "1",
        },
      ],
    };

    const baseItem = {
      key: "var-bcg||",
      productId: "p1",
      variantId: "var-bcg",
      variantName: "Reguler",
      name: "Brownies Citra",
      quantity: 1,
      unitPrice: "55000",
      modifierIds: [],
      modifierNames: [],
      modifierDelta: "0",
    };

    expect(
      evaluateCheckoutPromoFeedback({
        promoInput: "NOPE",
        matchedPromo: null,
        subtotalScale4: parseScale4("90000"),
        items: [baseItem],
        totalQty: 1,
      })?.valid,
    ).toBe(false);

    expect(
      evaluateCheckoutPromoFeedback({
        promoInput: "HAMPERSDUO",
        matchedPromo: bundlePromo,
        subtotalScale4: parseScale4("55000"),
        items: [baseItem],
        totalQty: 1,
      })?.message,
    ).toContain("min. belanja");

    expect(
      evaluateCheckoutPromoFeedback({
        promoInput: "HAMPERSDUO",
        matchedPromo: bundlePromo,
        subtotalScale4: parseScale4("93000"),
        items: [baseItem],
        totalQty: 1,
      })?.message,
    ).toContain("Roti Sobek");

    expect(
      evaluateCheckoutPromoFeedback({
        promoInput: "hampersduo",
        matchedPromo: bundlePromo,
        subtotalScale4: parseScale4("93000"),
        items: [
          baseItem,
          { ...baseItem, key: "var-rsk||", productId: "p2", variantId: "var-rsk", name: "Roti Sobek" },
        ],
        totalQty: 2,
      }),
    ).toEqual({ valid: true, message: "Voucher HAMPERSDUO siap diterapkan." });
  });

  it("caps PERCENT promo discount using max_discount_amount and validates submission fields", () => {
    const res = computeStorefrontCheckoutPreview({
      subtotal: 400_000,
      deliveryFee: 0,
      totalQty: 4,
      promo: {
        code: "HEMAT10",
        promo_type: "PERCENT",
        discount_value: "10",
        max_discount_amount: "25000",
        min_order_amount: "50000",
        remaining_quota: 5,
        valid_until: "2027-12-31T00:00:00Z",
      },
      taxEnabled: false,
      taxRatePct: 0,
      serviceChargePct: 0,
    });
    expect(res.discount).toBe(25_000);
    expect(res.total).toBe(375_000);

    expect(
      validateCheckoutSubmission({
        customerName: "Rina",
        customerPhone: "08123456789",
        orderType: "PRE_ORDER",
        pickupDate: "2027-01-10",
        fulfillment: "PICKUP",
        zoneId: "",
        address: "",
        privacyConsent: false,
      }),
    ).toContain("persetujuan");
    expect(
      validateCheckoutSubmission({
        customerName: "Rina",
        customerPhone: "08123456789",
        orderType: "PRE_ORDER",
        pickupDate: "2027-01-10",
        fulfillment: "PICKUP",
        zoneId: "",
        address: "",
        privacyConsent: true,
      }),
    ).toBeNull();
  });
});
