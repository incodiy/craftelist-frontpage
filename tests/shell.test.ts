import { afterEach, describe, expect, it } from "vitest";
import { readApiBaseUrl, readStorefrontBaseDomain } from "../src/lib/env";
import { extractTenantSlug } from "../src/middleware";
import { useStorefrontCartStore } from "../src/stores/cart-store";

describe("craftelist-frontpage shell", () => {
  const origApi = process.env.NEXT_PUBLIC_API_BASE_URL;
  const origDomain = process.env.NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN;

  afterEach(() => {
    if (origApi === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
    else process.env.NEXT_PUBLIC_API_BASE_URL = origApi;
    if (origDomain === undefined) delete process.env.NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN;
    else process.env.NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN = origDomain;
    useStorefrontCartStore.getState().clear();
  });

  it("fails fast when required env vars are missing", () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    delete process.env.NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN;
    expect(() => readApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_BASE_URL/);
    expect(() => readStorefrontBaseDomain()).toThrow(/NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN/);
  });

  it("extracts valid tenant slugs and rejects root/reserved/invalid hosts", () => {
    expect(extractTenantSlug("brownies-citra.craftelist.id", "craftelist.id")).toBe("brownies-citra");
    expect(extractTenantSlug("craftelist.id", "craftelist.id")).toBeNull();
    expect(extractTenantSlug("admin.craftelist.id", "craftelist.id")).toBeNull();
    expect(extractTenantSlug("app.craftelist.id", "craftelist.id")).toBeNull();
    expect(extractTenantSlug("www.craftelist.id", "craftelist.id")).toBeNull();
    expect(extractTenantSlug("a.b.craftelist.id", "craftelist.id")).toBeNull();
  });

  it("clears cart deterministically when switching tenant or outlet (SP-12)", () => {
    const store = useStorefrontCartStore.getState();
    store.addItem("brownies-citra", "outlet-a", {
      productId: "p-1",
      variantId: "v-1",
      variantName: "Reguler",
      name: "Brownies Reguler",
      quantity: 1,
      unitPrice: "55000",
      modifierIds: [],
      modifierNames: [],
      modifierDelta: "0",
    });
    expect(useStorefrontCartStore.getState().items).toHaveLength(1);

    store.switchScope("toko-lain", "outlet-b");
    expect(useStorefrontCartStore.getState().items).toHaveLength(0);
    expect(useStorefrontCartStore.getState().tenantSlug).toBe("toko-lain");
    expect(useStorefrontCartStore.getState().outletId).toBe("outlet-b");
  });
});
