import { beforeEach, describe, expect, it } from "vitest";
import { useStorefrontCartStore } from "../src/stores/cart-store";
import { makeIdemKey } from "../src/lib/storefront-api";

describe("Task 5f Storefront Space A & SP-12 Cart Guard", () => {
  beforeEach(() => {
    useStorefrontCartStore.getState().clear();
  });

  it("merges identical variant+modifier+notes quantities", () => {
    const store = useStorefrontCartStore.getState();
    store.addItem("oven-ibu", "out-1", {
      productId: "p1",
      variantId: "v1",
      variantName: "Reguler",
      name: "Brownies",
      quantity: 1,
      unitPrice: "55000.0000",
      modifierIds: ["m1"],
      modifierNames: ["Extra Keju"],
      modifierDelta: "5000.0000",
    });
    store.addItem("oven-ibu", "out-1", {
      productId: "p1",
      variantId: "v1",
      variantName: "Reguler",
      name: "Brownies",
      quantity: 2,
      unitPrice: "55000.0000",
      modifierIds: ["m1"],
      modifierNames: ["Extra Keju"],
      modifierDelta: "5000.0000",
    });

    const state = useStorefrontCartStore.getState();
    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantity).toBe(3);
  });

  it("clears cart when switching tenant or outlet (SP-12 single-outlet rule)", () => {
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
    });
    store.switchScope("oven-ibu", "out-2");
    expect(useStorefrontCartStore.getState().items).toHaveLength(0);
    expect(useStorefrontCartStore.getState().outletId).toBe("out-2");
  });

  it("generates unique idempotency keys with prefix", () => {
    const a = makeIdemKey("sf-ord");
    const b = makeIdemKey("sf-ord");
    expect(a.startsWith("sf-ord-")).toBe(true);
    expect(a).not.toBe(b);
  });
});
