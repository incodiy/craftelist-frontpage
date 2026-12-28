import { beforeEach, describe, expect, it } from "vitest";
import { useStorefrontCartStore } from "../src/stores/cart-store";

describe("Single-Outlet cart guard store", () => {
  beforeEach(() => {
    useStorefrontCartStore.getState().clear();
  });

  it("detects cross-outlet switches cleanly and isolates promo on switch", () => {
    const store = useStorefrontCartStore.getState();
    store.addItem("oven-ibu", "out-1", {
      productId: "p1",
      variantId: "v1",
      variantName: "Reguler",
      name: "Brownies",
      quantity: 1,
      unitPrice: "55000.0000",
      modifierIds: [],
      modifierNames: [],
      modifierDelta: "0.0000",
    }, "Outlet Pusat");
    store.setPromoCode("HEMAT10");

    expect(useStorefrontCartStore.getState().wouldCrossScope("oven-ibu", "out-1")).toBe(false);
    expect(useStorefrontCartStore.getState().wouldCrossScope("oven-ibu", "out-2")).toBe(true);
    expect(useStorefrontCartStore.getState().wouldCrossScope("roti-nusantara", "out-1")).toBe(true);

    useStorefrontCartStore.getState().switchScope("oven-ibu", "out-2", "Outlet Cabang");
    const after = useStorefrontCartStore.getState();
    expect(after.items).toHaveLength(0);
    expect(after.promoCode).toBeNull();
    expect(after.outletId).toBe("out-2");
    expect(after.outletName).toBe("Outlet Cabang");
  });
});
