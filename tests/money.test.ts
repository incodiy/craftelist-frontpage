import { describe, expect, it } from "vitest";
import {
  computeCheckoutPreviewExact,
  formatIdrFromScale4,
  formatScale4,
  mulScale4Int,
  parseScale4,
} from "../src/lib/money";

describe("BigInt scale-4 storefront money math", () => {
  it("parses and formats exact IDR without float drift", () => {
    const unit = parseScale4("38000.0000");
    const mod = parseScale4("2500.5000");
    const line = mulScale4Int(unit + mod, 3);
    expect(formatScale4(line)).toBe("121501.5000");
    expect(formatIdrFromScale4(line)).toBe("Rp 121.502");
  });

  it("computes percent promo + service charge + tax + delivery accurately", () => {
    const out = computeCheckoutPreviewExact({
      subtotal: parseScale4("100000"),
      deliveryFee: parseScale4("15000"),
      totalQty: 2,
      promo: { promo_type: "PERCENT", discount_value: "10", min_order_amount: "50000" },
      taxEnabled: true,
      taxRatePct: "11",
      serviceChargePct: "0",
    });
    expect(formatScale4(out.discount)).toBe("10000.0000");
    expect(formatScale4(out.tax)).toBe("9900.0000");
    expect(formatScale4(out.total)).toBe("114900.0000");
  });
});
