import { create } from "zustand";

export interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  variantName: string;
  name: string;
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
  items: CartItem[];
  switchScope: (tenantSlug: string, outletId: string) => void;
  addItem: (tenantSlug: string, outletId: string, item: Omit<CartItem, "key">) => void;
  updateQty: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
}

function makeItemKey(item: Omit<CartItem, "key">): string {
  const mods = [...item.modifierIds].sort().join(",");
  return `${item.variantId}|${mods}|${(item.notes ?? "").trim()}`;
}

/**
 * Single-Outlet Cart Guard (SP-12): switching tenant or outlet clears prior items.
 */
export const useStorefrontCartStore = create<StorefrontCartState>((set, get) => ({
  tenantSlug: null,
  outletId: null,
  items: [],
  switchScope: (tenantSlug, outletId) => {
    const state = get();
    if (state.tenantSlug !== tenantSlug || state.outletId !== outletId) {
      set({ tenantSlug, outletId, items: [] });
    }
  },
  addItem: (tenantSlug, outletId, item) => {
    const state = get();
    const sameScope = state.tenantSlug === tenantSlug && state.outletId === outletId;
    const baseItems = sameScope ? state.items : [];
    const key = makeItemKey(item);
    const idx = baseItems.findIndex((i) => i.key === key);
    if (idx >= 0) {
      const next = [...baseItems];
      next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
      set({ tenantSlug, outletId, items: next });
      return;
    }
    set({ tenantSlug, outletId, items: [...baseItems, { ...item, key }] });
  },
  updateQty: (key, quantity) => {
    if (quantity <= 0) {
      set({ items: get().items.filter((i) => i.key !== key) });
      return;
    }
    set({ items: get().items.map((i) => (i.key === key ? { ...i, quantity } : i)) });
  },
  removeItem: (key) => set({ items: get().items.filter((i) => i.key !== key) }),
  clear: () => set({ tenantSlug: null, outletId: null, items: [] }),
}));
