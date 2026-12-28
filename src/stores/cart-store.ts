import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  variantName: string;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  unitPrice: string;
  modifierIds: string[];
  modifierNames: string[];
  modifierDelta: string;
  notes?: string;
}

export interface StorefrontCartState {
  tenantSlug: string | null;
  outletId: string | null;
  outletName: string | null;
  promoCode: string | null;
  fulfillmentChoice: "PICKUP" | "DELIVERY";
  items: CartItem[];
  switchScope: (tenantSlug: string, outletId: string, outletName?: string | null) => void;
  addItem: (
    tenantSlug: string,
    outletId: string,
    item: Omit<CartItem, "key">,
    outletName?: string | null,
  ) => void;
  wouldCrossScope: (tenantSlug: string, outletId: string) => boolean;
  setPromoCode: (code: string | null) => void;
  setFulfillmentChoice: (choice: "PICKUP" | "DELIVERY") => void;
  updateQty: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
}

function makeItemKey(item: Omit<CartItem, "key">): string {
  const mods = [...item.modifierIds].sort().join(",");
  return `${item.variantId}|${mods}|${(item.notes ?? "").trim()}`;
}

/**
 * Single-Outlet Cart Guard (SP-12) persisted in localStorage (`craftelist_cart_v1`).
 * Never silently mixes items from different tenants or outlets.
 */
export const useStorefrontCartStore = create<StorefrontCartState>()(
  persist(
    (set, get) => ({
      tenantSlug: null,
      outletId: null,
      outletName: null,
      promoCode: null,
      fulfillmentChoice: "PICKUP",
      items: [],
      wouldCrossScope: (tenantSlug, outletId) => {
        const state = get();
        if (state.items.length === 0) return false;
        return state.tenantSlug !== tenantSlug || state.outletId !== outletId;
      },
      switchScope: (tenantSlug, outletId, outletName = null) => {
        const state = get();
        if (state.tenantSlug !== tenantSlug || state.outletId !== outletId) {
          set({ tenantSlug, outletId, outletName, promoCode: null, items: [] });
        } else if (outletName && state.outletName !== outletName) {
          set({ outletName });
        }
      },
      addItem: (tenantSlug, outletId, item, outletName = null) => {
        const state = get();
        const sameScope = state.tenantSlug === tenantSlug && state.outletId === outletId;
        const baseItems = sameScope ? state.items : [];
        const key = makeItemKey(item);
        const idx = baseItems.findIndex((i) => i.key === key);
        const nextOutletName = outletName ?? (sameScope ? state.outletName : null);
        if (idx >= 0) {
          const next = [...baseItems];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
          set({
            tenantSlug,
            outletId,
            outletName: nextOutletName,
            promoCode: sameScope ? state.promoCode : null,
            items: next,
          });
          return;
        }
        set({
          tenantSlug,
          outletId,
          outletName: nextOutletName,
          promoCode: sameScope ? state.promoCode : null,
          items: [...baseItems, { ...item, key }],
        });
      },
      setPromoCode: (promoCode) => set({ promoCode: promoCode?.trim() || null }),
      setFulfillmentChoice: (fulfillmentChoice) => set({ fulfillmentChoice }),
      updateQty: (key, quantity) => {
        if (quantity <= 0) {
          set({ items: get().items.filter((i) => i.key !== key) });
          return;
        }
        set({ items: get().items.map((i) => (i.key === key ? { ...i, quantity } : i)) });
      },
      removeItem: (key) => set({ items: get().items.filter((i) => i.key !== key) }),
      clear: () =>
        set({
          tenantSlug: null,
          outletId: null,
          outletName: null,
          promoCode: null,
          items: [],
        }),
    }),
    {
      name: "craftelist_cart_v1",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? window.localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            },
      ),
    },
  ),
);
